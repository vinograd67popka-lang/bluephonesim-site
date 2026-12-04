// BPS Update API — Cloudflare Pages Function: GET /api/updates/{appId}[?versionCode=N]
// Использует только публичный (anon/publishable) ключ Supabase; доступ ограничен RLS: читаются лишь опубликованные версии.
const SB_URL = "https://scnhziqfuendktghwbcw.supabase.co";
const SB_KEY = "sb_publishable_gLC7T_Chk_1472UBnUHhYw_weoHuY5x";
const H = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=60, stale-while-revalidate=120"
};
const fail = (code, status) => new Response(JSON.stringify({ error: code }), { status, headers: { ...H, "Cache-Control": "no-store" } });

export async function onRequest({ request, params, env }) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  if (request.method !== "GET" && request.method !== "HEAD") return fail("method_not_allowed", 405);
  const id = String(params.appId || "").toLowerCase();
  if (!/^[a-z0-9-]{1,64}$/.test(id)) return fail("invalid_app_id", 400);
  const base = env.SUPABASE_URL || SB_URL, key = env.SUPABASE_ANON_KEY || SB_KEY;
  const q = p => fetch(`${base}/rest/v1/${p}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  let v, a;
  try {
    [v, a] = await Promise.all([
      q(`app_versions?app_id=eq.${id}&published=eq.true&order=version_code.desc&limit=1&select=*`),
      q(`apps?slug=eq.${id}&select=name&limit=1`)]);
  } catch { return fail("upstream_error", 502); }
  if (!v.length) return fail(a.length ? "no_published_version" : "unknown_app", 404);
  const r = v[0], cur = parseInt(new URL(request.url).searchParams.get("versionCode"), 10), has = Number.isInteger(cur);
  const dl = r.apk_path ? `${base}/storage/v1/object/public/releases/${r.apk_path.split("/").map(encodeURIComponent).join("/")}` : (r.download_url || null);
  return new Response(JSON.stringify({
    appId: id,
    appName: a[0]?.name || id,
    latestVersion: r.version,
    versionCode: r.version_code,
    minVersionCode: r.min_version_code,
    updateAvailable: has ? r.version_code > cur : false,
    forceUpdate: has ? (cur < r.min_version_code || (r.force_update && cur < r.version_code)) : !!r.force_update,
    downloadUrl: dl,
    changelog: Array.isArray(r.changelog) ? r.changelog : [],
    fileSize: r.file_size ?? null,
    publishedAt: r.published_at
  }), { headers: H });
}
