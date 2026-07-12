import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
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
      const statusRes = await fetch(`https://api.palpluss.com/v1/payments/${transactionId}`, {
        method: 'GET',
        headers: { 'Authorization': `Basic ${basicAuth}` },
      });
      const statusText = await statusRes.text();
      let statusData: any;
      try { statusData = JSON.parse(statusText); } catch { statusData = { raw: statusText }; }
      return new Response(JSON.stringify(statusData), {
        status: statusRes.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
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