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

    const username = Deno.env.get('PAYHERO_API_USERNAME');
    const password = Deno.env.get('PAYHERO_API_PASSWORD');
    const channelId = Deno.env.get('PAYHERO_CHANNEL_ID');

    if (!username || !password || !channelId) {
      throw new Error('PayHero credentials are not configured');
    }

    // PayHero uses Basic Auth: base64(username:password)
    const basicAuth = btoa(`${username}:${password}`);

    const payload = {
      amount: Number(amount),
      phone_number: phone,
      channel_id: Number(channelId),
      provider: "m-pesa",
      external_reference: local_id || `LOAN_${Date.now()}`,
      customer_name: transaction_desc || "Loan Withdrawal Fee",
      callback_url: "https://example.com/callback",
    };

    const response = await fetch('https://backend.payhero.co.ke/api/v2/payments', {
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
      console.error(`PayHero error [${response.status}]:`, text);
      return new Response(JSON.stringify({ error: 'PayHero request failed', status: response.status, details: data }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('PayHero payment error:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});