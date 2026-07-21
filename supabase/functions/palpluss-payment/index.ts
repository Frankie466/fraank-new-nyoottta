import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NESTLINK_TXN_RE = /^ws_CO_/i;

const tryPalplussPayment = async ({
  phone,
  amount,
  local_id,
  transaction_desc,
}: {
  phone: string;
  amount: number;
  local_id?: string;
  transaction_desc?: string;
}) => {
  const apiKey = Deno.env.get("PALPLUSS_API_KEY");
  const rawChannelId = Deno.env.get("PALPLUSS_CHANNEL_ID")?.trim();
  const channelId = rawChannelId && UUID_RE.test(rawChannelId) ? rawChannelId : undefined;

  if (!apiKey) {
    throw new Error("PALPLUSS_API_KEY is not configured");
  }

  if (rawChannelId && !channelId) {
    console.warn("PALPLUSS_CHANNEL_ID is configured but is not a valid UUID; omitting optional channelId");
  }

  const basicAuth = btoa(`${apiKey}:`);
  const accountReference = (local_id || `LOAN_${Date.now()}`).toString().slice(0, 12);
  const transactionDesc = (transaction_desc || "Loan fee").toString().slice(0, 13);

  const payload: Record<string, unknown> = {
    amount,
    phone,
    accountReference,
    transactionDesc,
    callbackUrl: "https://example.com/webhooks/palpluss",
  };
  if (channelId) payload.channelId = channelId;

  const response = await fetch("https://api.palpluss.com/v1/payments/stk", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${basicAuth}`,
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    throw new Error(
      JSON.stringify({
        message: "Palpluss request failed",
        status: response.status,
        details: data,
      })
    );
  }

  if (data?.success === false) {
    throw new Error(
      JSON.stringify({
        message: data?.error?.message || "Palpluss request failed",
        status: response.status,
        details: data,
      })
    );
  }

  return data;
};

const tryNestlinkPayment = async ({
  phone,
  amount,
  local_id,
  transaction_desc,
}: {
  phone: string;
  amount: number;
  local_id?: string;
  transaction_desc?: string;
}) => {
  const apiSecret = Deno.env.get("NESTLINK_API_SECRET");
  if (!apiSecret) {
    throw new Error("NESTLINK_API_SECRET is not configured; cannot fall back to Nestlink");
  }

  const response = await fetch("https://api.nestlink.co.ke/runPrompt", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Api-Secret": apiSecret,
    },
    body: JSON.stringify({
      phone,
      amount,
      local_id: local_id || `LOAN_${Date.now()}`,
      transaction_desc: transaction_desc || "Loan withdrawal fee payment",
    }),
  });

  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }

  if (!response.ok || data?.status !== true) {
    throw new Error(
      JSON.stringify({
        message: data?.msg || "Nestlink request failed",
        status: response.status,
        details: data,
      })
    );
  }

  // Normalize Nestlink response to a Palpluss-like shape so the client can poll uniformly.
  const nestData = data?.data ?? {};
  return {
    success: true,
    data: {
      transactionId: nestData.CheckoutRequestID,
      provider: "nestlink",
      ld_id: nestData.MerchantRequestID || nestData.ld_id,
      local_id: nestData.local_id,
      status: "PENDING",
      confirmationLink: nestData.ConfirmationLink,
      raw: nestData,
    },
  };
};

const checkPalplussStatus = async (transactionId: string) => {
  const apiKey = Deno.env.get("PALPLUSS_API_KEY");
  if (!apiKey) throw new Error("PALPLUSS_API_KEY is not configured");
  const basicAuth = btoa(`${apiKey}:`);

  const statusRes = await fetch(`https://api.palpluss.com/v1/transactions/${transactionId}`, {
    method: "GET",
    headers: { Authorization: `Basic ${basicAuth}` },
  });
  const statusText = await statusRes.text();
  let statusData: any;
  try {
    statusData = JSON.parse(statusText);
  } catch {
    statusData = { raw: statusText };
  }

  if (!statusRes.ok) {
    return {
      success: false,
      data: {
        transactionId,
        status: "UNKNOWN",
        resultDescription: statusData?.error?.message || statusData?.message || "Unable to confirm payment status yet",
      },
      error: {
        code: `HTTP_${statusRes.status}`,
        details: statusData,
      },
    };
  }

  return statusData;
};

const checkNestlinkStatus = async (ld_id: string, local_id: string) => {
  const url = `https://api.nestlink.co.ke/?action=paymentStatus&ld_id=${encodeURIComponent(
    ld_id
  )}&local_id=${encodeURIComponent(local_id)}`;

  const response = await fetch(url);
  const text = await response.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    return {
      success: false,
      data: { status: "UNKNOWN" },
      error: { code: `HTTP_${response.status}`, details: data },
    };
  }

  // Nestlink status response shape is similar to its payment response.
  const status = data?.data?.status || data?.status || "UNKNOWN";
  return {
    success: true,
    data: {
      status: typeof status === "string" ? status.toUpperCase() : status,
      resultDescription: data?.msg || data?.data?.note || "",
      raw: data,
    },
  };
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { phone, amount, local_id, transaction_desc, transactionId, provider, ld_id, local_id: statusLocalId, forceProvider } = body ?? {};

    // Status check mode — poll transaction status by ID.
    if (transactionId) {
      if (typeof transactionId !== "string") {
        return jsonResponse({ success: false, error: "A valid transactionId is required" }, 400);
      }

      const isNestlink = provider === "nestlink" || NESTLINK_TXN_RE.test(transactionId);
      if (isNestlink) {
        const nestLdId = ld_id || transactionId;
        const nestLocalId = statusLocalId || local_id;
        if (!nestLdId || !nestLocalId) {
          return jsonResponse(
            { success: false, error: "Nestlink status check requires ld_id and local_id" },
            400
          );
        }
        return jsonResponse(await checkNestlinkStatus(nestLdId, nestLocalId));
      }

      if (!UUID_RE.test(transactionId)) {
        return jsonResponse({ success: false, error: "A valid transactionId is required" }, 400);
      }

      return jsonResponse(await checkPalplussStatus(transactionId));
    }

    if (typeof phone !== "string" || !phone.trim() || amount === undefined || Number.isNaN(Number(amount))) {
      return jsonResponse({ error: "Phone and amount are required" }, 400);
    }

    if (Number(amount) <= 0) {
      return jsonResponse({ error: "Amount must be greater than zero" }, 400);
    }

    const normalizedPhone = phone.replace(/\s+/g, "").replace(/^\+/, "");
    if (!/^254\d{9}$/.test(normalizedPhone)) {
      return jsonResponse({ error: "Phone must be in 254XXXXXXXXX format" }, 400);
    }

    if (local_id !== undefined && typeof local_id !== "string") {
      return jsonResponse({ error: "local_id must be a string" }, 400);
    }

    if (transaction_desc !== undefined && typeof transaction_desc !== "string") {
      return jsonResponse({ error: "transaction_desc must be a string" }, 400);
    }

    const paymentParams = {
      phone: normalizedPhone,
      amount: Number(amount),
      local_id,
      transaction_desc,
    };

    if (forceProvider === "nestlink") {
      try {
        return jsonResponse(await tryNestlinkPayment(paymentParams));
      } catch (e) {
        return jsonResponse({ error: "Nestlink failed", details: (e as Error).message }, 500);
      }
    }

    if (forceProvider === "palpluss") {
      try {
        return jsonResponse(await tryPalplussPayment(paymentParams));
      } catch (e) {
        return jsonResponse({ error: "Palpluss failed", details: (e as Error).message }, 500);
      }
    }

    try {
      const palplussData = await tryPalplussPayment(paymentParams);
      return jsonResponse(palplussData);
    } catch (palplussError) {
      console.error("Palpluss payment failed; falling back to Nestlink:", palplussError);
      try {
        const nestlinkData = await tryNestlinkPayment(paymentParams);
        return jsonResponse(nestlinkData);
      } catch (nestlinkError) {
        console.error("Nestlink fallback also failed:", nestlinkError);
        const err = nestlinkError as Error;
        let parsed: any;
        try {
          parsed = JSON.parse(err.message);
        } catch {
          parsed = { message: err.message };
        }
        return jsonResponse({ error: "Payment providers failed", palpluss: palplussError.message, nestlink: parsed }, 500);
      }
    }
  } catch (error) {
    console.error("Payment gateway error:", error);
    return jsonResponse({ error: (error as Error).message }, 500);
  }
});
