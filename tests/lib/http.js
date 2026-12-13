// Tiny fetch helper shared by the API/security tests.
const BASE = process.env.API_URL || "http://localhost:4000/api/v1";

async function call(method, path, { token, body, headers = {}, raw = false } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let payload;
  if (body !== undefined) {
    if (body instanceof FormData) payload = body;
    else {
      h["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
  }
  const res = await fetch(`${BASE}${path}`, { method, headers: h, body: payload });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-json */ }
  return { status: res.status, headers: res.headers, text, json, raw: raw ? text : undefined };
}

module.exports = { BASE, call };
