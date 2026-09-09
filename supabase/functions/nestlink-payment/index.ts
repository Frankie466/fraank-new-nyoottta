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
    const { phone, amount, local_id, transaction_desc, transactionId } = await req.json();

    const apiSecret = Deno.env.get('NESTLINK_API_SECRET');
    if (!apiSecret) {
      throw new Error('NESTLINK_API_SECRET is not configured');
    }

    // Status check mode
    if (transactionId) {
      const url = new URL('https://api.nestlink.co.ke/');
      url.searchParams.set('action', 'paymentStatus');
      url.searchParams.set('ld_id', String(transactionId));
      if (local_id) url.searchParams.set('local_id', String(local_id));

      const statusRes = await fetch(url.toString(), {
        method: 'GET',
        headers: { 'Api-Secret': apiSecret },
      });
      const statusText = await statusRes.text();
      let statusData: unknown;
      try { statusData = JSON.parse(statusText); } catch { statusData = { raw: statusText }; }

      return new Response(JSON.stringify(statusData), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!phone || !amount) {
      return new Response(JSON.stringify({ error: "Phone and amount are required" }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }


    const response = await fetch('https://api.nestlink.co.ke/runPrompt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Api-Secret': apiSecret,
      },
      body: JSON.stringify({
        phone,
        amount,
        local_id: local_id || `LOAN_${Date.now()}`,
        transaction_desc: transaction_desc || `Loan withdrawal fee payment`,
      }),
    });

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      status: response.ok ? 200 : 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('NestLink payment error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
