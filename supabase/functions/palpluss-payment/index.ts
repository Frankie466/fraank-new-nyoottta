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
    const { phone, amount, local_id, transaction_desc } = await req.json();

    if (!phone || !amount) {
      return new Response(JSON.stringify({ error: "Phone and amount are required" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authToken = Deno.env.get('PALPLUSS_AUTH_TOKEN');
    const channelId = Deno.env.get('PALPLUSS_CHANNEL_ID');

    if (!authToken || !channelId) {
      throw new Error('Palpluss credentials are not configured');
    }

    const payload = {
      amount: Number(amount),
      phone,
      accountReference: local_id || `LOAN_${Date.now()}`,
      transactionDesc: transaction_desc || 'Loan withdrawal fee payment',
      channelId,
      callbackUrl: 'https://example.com/webhooks/palpluss',
    };

    const response = await fetch('https://api.palpluss.com/v1/payments/stk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authToken}`,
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