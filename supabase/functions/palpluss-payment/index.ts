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
    const rawChannelId = Deno.env.get('PALPLUSS_CHANNEL_ID')?.trim();
    const channelId = rawChannelId && UUID_RE.test(rawChannelId) ? rawChannelId : undefined;

    if (!apiKey) {
      throw new Error('PALPLUSS_API_KEY is not configured');
    }

    // Palpluss uses HTTP Basic Auth: base64(apiKey:) — trailing colon = empty password.
    const basicAuth = btoa(`${apiKey}:`);

    // Status check mode — poll transaction status by ID.
    if (transactionId) {
      if (typeof transactionId !== 'string' || !transactionId.trim()) {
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

      console.log('Palpluss status response:', statusText);
      const t = statusData?.data?.transaction ?? statusData?.data ?? statusData?.transaction ?? statusData ?? {};
      const rawStatus = String(t?.status ?? t?.state ?? '').toUpperCase();
      const rc = t?.resultCode ?? t?.result_code ?? t?.ResultCode;
      let status = 'PENDING';
      if (['SUCCESS', 'SUCCESSFUL', 'SUCCEEDED', 'COMPLETED', 'COMPLETE', 'PAID'].includes(rawStatus)) status = 'SUCCESS';
      else if (['FAILED', 'FAILURE', 'CANCELLED', 'CANCELED', 'REVERSED', 'EXPIRED', 'TIMEOUT', 'REJECTED', 'ERROR'].includes(rawStatus)) status = 'FAILED';
      else if (rc !== undefined && rc !== null && rc !== '' && rawStatus !== 'PENDING' && rawStatus !== 'PROCESSING' && rawStatus !== 'QUEUED') {
        status = String(rc) === '0' ? 'SUCCESS' : 'FAILED';
      }
      return jsonResponse({
        success: true,
        data: {
          transactionId,
          status,
          resultCode: rc,
          resultDescription: t?.resultDesc ?? t?.resultDescription ?? t?.result_desc ?? '',
          raw: statusData,
        },
      });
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

    if (rawChannelId && !channelId) {
      console.warn('PALPLUSS_CHANNEL_ID is configured but is not a valid UUID; omitting optional channelId');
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