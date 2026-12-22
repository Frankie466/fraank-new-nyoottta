import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;

const readJson = async (response: Response): Promise<Record<string, unknown> | null> => {
  const text = await response.text();
  if (!text) return null;
  try {
    return asRecord(JSON.parse(text));
  } catch {
    return null;
  }
};

const readMessage = (data: Record<string, unknown>) =>
  [data.message, data.error].find(
    (value): value is string => typeof value === "string" && value.trim().length > 0,
  );

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ success: false, error: "Method not allowed" }, 405);
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ success: false, error: "A JSON object is required" }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ success: false, error: "Invalid JSON request body" }, 400);
  }

  const apiKey = Deno.env.get("ZETUPAY_SECRET_KEY")?.trim();
  const paymentKey = body.paymentKey ?? body.transactionId;

  if (typeof paymentKey === "string" && paymentKey.trim()) {
    if (!apiKey) {
      return jsonResponse({ success: false, error: "ZETUPAY_SECRET_KEY is not configured" }, 500);
    }

    let statusResponse: Response;
    try {
      statusResponse = await fetch(
        `https://pay.zetupay.co.ke/api/v1/payment/stk-push/${encodeURIComponent(paymentKey)}`,
        { headers: { Authorization: `Bearer ${apiKey}` } },
      );
    } catch (error) {
      console.error("ZetuPay status request failed:", error);
      return jsonResponse({ success: false, error: "Unable to reach ZetuPay to check payment status" }, 502);
    }

    const statusData = await readJson(statusResponse);
    if (!statusData) {
      return jsonResponse({ success: false, error: "ZetuPay returned an invalid status response" }, 502);
    }
    if (!statusResponse.ok) {
      return jsonResponse({
        success: false,
        error: readMessage(statusData) || "Unable to check ZetuPay payment status",
      }, 502);
    }
    return jsonResponse(statusData);
  }

  const { phone, amount, local_id, transaction_desc } = body;
  if (
    typeof phone !== "string" ||
    !/^(?:254|0)(?:7|1)\d{8}$/.test(phone) ||
    typeof amount !== "number" ||
    !Number.isInteger(amount) ||
    amount < 1 ||
    amount > 250000 ||
    typeof local_id !== "string" ||
    !local_id.trim() ||
    local_id.length > 100
  ) {
    return jsonResponse({ success: false, error: "Invalid phone, amount, or payment reference" }, 400);
  }

  if (!apiKey) {
    return jsonResponse({
      success: false,
      fallbackSafe: true,
      error: "ZETUPAY_SECRET_KEY is not configured",
    });
  }

  let paymentResponse: Response;
  try {
    paymentResponse = await fetch("https://pay.zetupay.co.ke/api/v1/payment/stk-push", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": local_id,
      },
      body: JSON.stringify({
        amount,
        phoneNumber: phone,
        reference: local_id,
        ...(typeof transaction_desc === "string" && transaction_desc
          ? { identifier: transaction_desc.slice(0, 100) }
          : {}),
      }),
    });
  } catch (error) {
    console.error("ZetuPay payment request failed without a response:", error);
    return jsonResponse({
      success: false,
      fallbackSafe: false,
      error: "ZetuPay did not confirm whether it sent the prompt. Check payment status before retrying.",
    });
  }

  const paymentData = await readJson(paymentResponse);
  if (!paymentData) {
    return jsonResponse({
      success: false,
      fallbackSafe: false,
      error: "ZetuPay returned an invalid response. Check payment status before retrying.",
    });
  }

  const returnedPaymentKey = asRecord(paymentData.data)?.paymentKey;
  if (paymentResponse.ok && paymentData.success === true && typeof returnedPaymentKey === "string") {
    return jsonResponse(paymentData);
  }

  const fallbackSafe =
    [400, 401, 402, 403, 404, 422].includes(paymentResponse.status) &&
    typeof returnedPaymentKey !== "string";
  return jsonResponse({
    success: false,
    fallbackSafe,
    error: readMessage(paymentData) || `ZetuPay rejected the request (${paymentResponse.status})`,
  });
});
