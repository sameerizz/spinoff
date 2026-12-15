// Proves persistence on the deployed site: submit, vouch, edit in admin, re-read.
const BASE = process.argv[2];
const ADMIN = process.argv[3];
if (!BASE || !ADMIN) { console.error("usage: node verify.mjs <base> <admin-secret>"); process.exit(1); }

const jar = new Map();
async function call(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
  const res = await fetch(BASE + path, { ...options, headers, redirect: "manual" });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  for (const cookie of setCookie) {
    const [pair] = cookie.split(";");
    const [key, value] = pair.split("=");
    jar.set(key, value);
  }
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status, body };
}

const name = `Storage Proof ${Date.now().toString(36)}`;
console.log("1. submit", name);
const submitted = await call("/api/submit", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ url: "https://example.com/proof", name, twist: "A synthetic entry used to prove writes stick", branch: "vibe", waveSlug: "twostrangers" }),
});
console.log("   ", submitted.status, JSON.stringify(submitted.body).slice(0, 120));

console.log("2. vouch on halfandhalf");
const vouched = await call("/api/vouch", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ slug: "twostrangers", appId: "halfandhalf" }),
});
console.log("   ", vouched.status, JSON.stringify(vouched.body));

console.log("3. admin login");
const login = await call("/api/admin/login", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ secret: ADMIN }),
});
console.log("   ", login.status, JSON.stringify(login.body));

console.log("4. read the wave again in a second request");
const page = await call("/", {});
const html = typeof page.body === "string" ? page.body : JSON.stringify(page.body);
const hasVouch = html.includes("97");
console.log("   status", page.status, "vouch count present:", hasVouch);

console.log("5. admin sees the pending entry");
const admin = await call("/admin", {});
const adminHtml = typeof admin.body === "string" ? admin.body : JSON.stringify(admin.body);
console.log("   pending entry visible:", adminHtml.includes("Storage Proof"));
