import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { phone, amount, local_id, transaction_desc, transactionId } = body ?? {};

    const apiKey = Deno.env.get('PALPLUSS_API_KEY');
    const channelId = Deno.env.get('PALPLUSS_CHANNEL_ID');

    if (!apiKey) {
      throw new Error('PALPLUSS_API_KEY is not configured');
    }

    // Palpluss uses HTTP Basic Auth: base64(apiKey:) — trailing colon = empty password.
    const basicAuth = btoa(`${apiKey}:`);

    // Status check mode — poll transaction status by ID.
    if (transactionId) {
      if (typeof transactionId !== 'string' || !UUID_RE.test(transactionId)) {
        return jsonResponse({ success: false, error: 'A valid transactionId is required' }, 400);
      }

      const statusRes = await fetch(`https://api.palpluss.com/v1/transactions/${transactionId}`, {
        method: 'GET',
        headers: { 'Authorization': `Basic ${basicAuth}` },
      });
      const statusText = await statusRes.text();
      let statusData: any;
      try { statusData = JSON.parse(statusText); } catch { statusData = { raw: statusText }; }

      if (!statusRes.ok) {
        console.error(`Palpluss status error [${statusRes.status}]:`, statusText);
        return jsonResponse({
          success: false,
          data: {
            transactionId,
            status: 'UNKNOWN',
            resultDescription: statusData?.error?.message || statusData?.message || 'Unable to confirm payment status yet',
          },
          error: {
            code: `HTTP_${statusRes.status}`,
            details: statusData,
          },
        });
      }

      return jsonResponse(statusData);
    }

    if (typeof phone !== 'string' || !phone.trim() || amount === undefined || Number.isNaN(Number(amount))) {
      return jsonResponse({ error: "Phone and amount are required" }, 400);
    }

    if (Number(amount) <= 0) {
      return jsonResponse({ error: "Amount must be greater than zero" }, 400);
    }

    const normalizedPhone = phone.replace(/\s+/g, '').replace(/^\+/, '');
    if (!/^254\d{9}$/.test(normalizedPhone)) {
      return jsonResponse({ error: "Phone must be in 254XXXXXXXXX format" }, 400);
    }

    if (local_id !== undefined && typeof local_id !== 'string') {
      return jsonResponse({ error: "local_id must be a string" }, 400);
    }

    if (transaction_desc !== undefined && typeof transaction_desc !== 'string') {
      return jsonResponse({ error: "transaction_desc must be a string" }, 400);
    }

    if (channelId && !UUID_RE.test(channelId)) {
      console.error('PALPLUSS_CHANNEL_ID is configured but is not a valid UUID');
      return jsonResponse({ error: "Payment channel is not configured correctly" }, 500);
    }

    // Palpluss field length limits.
    const accountReference = (local_id || `LOAN_${Date.now()}`).toString().slice(0, 12);
    const transactionDesc = (transaction_desc || 'Loan fee').toString().slice(0, 13);

    const payload: Record<string, unknown> = {
      amount: Number(amount),
      phone: normalizedPhone,
      accountReference,
      transactionDesc,
      callbackUrl: 'https://example.com/webhooks/palpluss',
    };

    if (channelId) {
      payload.channelId = channelId;
    }

    const response = await fetch('https://api.palpluss.com/v1/payments/stk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${basicAuth}`,
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let data: any;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (!response.ok) {
      console.error(`Palpluss error [${response.status}]:`, text);
      return jsonResponse({ error: 'Palpluss request failed', status: response.status, details: data }, response.status);
    }

    return jsonResponse(data);
  } catch (error) {
    console.error('Palpluss payment error:', error);
    return jsonResponse({ error: (error as Error).message }, 500);
  }
});
      });
    }

    if (!phone || !amount) {
      return new Response(JSON.stringify({ error: "Phone and amount are required" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Palpluss field length limits.
    const accountReference = (local_id || `LOAN_${Date.now()}`).toString().slice(0, 12);
    const transactionDesc = (transaction_desc || 'Loan fee').toString().slice(0, 13);

    const payload: Record<string, unknown> = {
      amount: Number(amount),
      phone,
      accountReference,
      transactionDesc,
      callbackUrl: 'https://example.com/webhooks/palpluss',
    };
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (channelId && UUID_RE.test(channelId)) {
      payload.channelId = channelId;
    }

    const response = await fetch('https://api.palpluss.com/v1/payments/stk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${basicAuth}`,
      },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    let data: any;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (!response.ok) {
      console.error(`Palpluss error [${response.status}]:`, text);
      return new Response(JSON.stringify({ error: 'Palpluss request failed', status: response.status, details: data }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Palpluss payment error:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});