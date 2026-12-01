// hostel-meals-api: read-only meals report store. Never books. No portal credentials.
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
const FORM = '<!doctype html><meta charset=utf-8><title>meals ingest</title><body><form onsubmit="return false"><input id=k type=password name=password autocomplete=current-password placeholder=key><br><textarea id=j rows=8 cols=60 placeholder=json></textarea><br><button id=go type=button>Send</button></form><pre id=out></pre><script>document.getElementById("go").onclick=async()=>{const r=await fetch("/api/ingest",{method:"POST",headers:{"x-ingest-key":document.getElementById("k").value,"content-type":"application/json"},body:document.getElementById("j").value});document.getElementById("out").textContent=r.status+" "+await r.text()}</script>';
export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    if (req.method === "OPTIONS") return J({});
    if (p === "/api/health") return J({ ok: true });
    if (p === "/ingest-form") return new Response(FORM, { headers: { "content-type": "text/html; charset=utf-8" } });
    try {
      if (p === "/api/ingest" && req.method === "POST") {
        if (!env.INGEST_KEY || req.headers.get("x-ingest-key") !== env.INGEST_KEY) return J({ error: "no" }, 403);
        const b = await req.json();
        if (!Array.isArray(b.days)) return J({ error: "days[] required" }, 400);
        const days = b.days.slice(0, 5); // last 5 open days, newest first
        await env.KV.put("meals", JSON.stringify({ days, updated: Date.now() }));
        return J({ ok: true, n: days.length });
      }
      if (p === "/api/meals") {
        if (!env.WIDGET_KEY || req.headers.get("x-widget-key") !== env.WIDGET_KEY) return J({ error: "forbidden" }, 403);
        const v = await env.KV.get("meals");
        return J(v ? JSON.parse(v) : { days: [], updated: 0 });
      }
      return J({ error: "not found" }, 404);
    } catch (e) { return J({ error: String(e) }, 502); }
  },
};
