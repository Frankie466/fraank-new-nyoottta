import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const BASE = "https://api.paynecta.co.ke/v1";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

let cachedToken: { token: string; exp: number } | null = null;

async function getToken(force = false): Promise<string> {
  if (!force && cachedToken && cachedToken.exp > Date.now()) return cachedToken.token;
  const pk = Deno.env.get("PAYNECTA_PUBLIC_KEY");
  const sk = Deno.env.get("PAYNECTA_SECRET_KEY");
  if (!pk || !sk) throw new Error("Paynecta keys are not configured");
  const res = await fetch(`${BASE}/auth/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${btoa(`${pk}:${sk}`)}` },
  });
  const d = await res.json().catch(() => ({}));
  const token = d?.data?.access_token ?? d?.data?.token ?? d?.access_token;
  if (!res.ok || !token) throw new Error(d?.message || `Paynecta auth failed (${res.status})`);
  cachedToken = { token, exp: Date.now() + 50 * 60 * 1000 };
  return token;
}

async function api(path: string, init: RequestInit = {}) {
  let token = await getToken();
  const call = (t: string) =>
    fetch(`${BASE}${path}`, {
      ...init,
      headers: { ...(init.headers || {}), Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
    });
  let res = await call(token);
  if (res.status === 401) {
    token = await getToken(true);
    res = await call(token);
  }
  const d = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data: d };
}

let cachedTapflow: string | null = null;
async function getTapflow(): Promise<string> {
  const env = Deno.env.get("PAYNECTA_TAPFLOW");
  if (env) return env;
  if (cachedTapflow) return cachedTapflow;
  const r = await api("/tapflows?usable=true");
  const list = Array.isArray(r.data?.data) ? r.data.data : r.data?.data?.items ?? r.data?.data?.tapflows ?? [];
  const tf = list[0];
  const id = tf?.id ?? tf?.address ?? tf?.slug;
  if (!id) { const all = await api("/tapflows"); throw new Error("No usable Paynecta TapFlow found (needs one open to any amount). usable=" + JSON.stringify(r.data).slice(0,400) + " all=" + JSON.stringify(all.data).slice(0,600)); }
  cachedTapflow = String(id);
  return cachedTapflow;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const body = await req.json().catch(() => ({}));
    const { amount, local_id, transactionId, return_url } = body ?? {};

    if (transactionId) {
      if (typeof transactionId !== "string" || !/^[\w-]{3,100}$/.test(transactionId)) {
        return json({ success: false, error: "Invalid transactionId" }, 400);
      }
      const r = await api(`/checkout_sessions/${encodeURIComponent(transactionId)}`);
      if (!r.ok) return json({ success: false, data: { transactionId, status: "UNKNOWN" } });
      const p = r.data?.data?.payment;
      const ps = String(p?.status ?? "").toLowerCase();
      const ss = String(r.data?.data?.status ?? "").toLowerCase();
      let status = "PENDING";
      if (ps === "succeeded") status = "SUCCESS";
      else if (["failed", "cancelled", "canceled", "declined", "expired", "timeout"].includes(ps)) status = "FAILED";
      else if (!p && ["expired", "cancelled", "canceled"].includes(ss)) status = "FAILED";
      return json({ success: true, data: { transactionId, status, resultDesc: p?.status ?? ss } });
    }

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > 250000) return json({ error: "Invalid amount" }, 400);

    const tapflow = await getTapflow();
    const payload: Record<string, unknown> = {
      tapflow,
      amount: Math.round(amt * 100),
      reference: typeof local_id === "string" ? local_id.slice(0, 60) : `GRANT_${Date.now()}`,
    };
    if (typeof return_url === "string" && return_url.startsWith("https://")) {
      payload.redirect_url = return_url;
      payload.cancel_url = return_url;
    }
    const r = await api("/checkout_sessions", { method: "POST", body: JSON.stringify(payload) });
    if (!r.ok || !r.data?.data?.url) {
      console.error("Paynecta checkout error", r.status, JSON.stringify(r.data));
      return json({ success: false, error: r.data?.message || "Paynecta request failed", details: r.data }, 400);
    }
    return json({
      success: true,
      provider: "paynecta",
      data: { transactionId: r.data.data.id, checkoutUrl: r.data.data.url, status: "PENDING" },
    });
  } catch (e) {
    console.error("Paynecta error:", e);
    return json({ success: false, error: (e as Error).message }, 500);
  }
});
