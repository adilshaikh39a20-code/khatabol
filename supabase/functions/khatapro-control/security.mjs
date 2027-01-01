export function constantTimeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

export function isValidInstallationId(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function parseJsonBody(request, maxBytes = 64 * 1024) {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) return { ok: false, status: 413, error: 'payload_too_large' };
  let text;
  try {
    text = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'invalid_body' };
  }
  if (new TextEncoder().encode(text).byteLength > maxBytes) return { ok: false, status: 413, error: 'payload_too_large' };
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, status: 400, error: 'invalid_json_object' };
    return { ok: true, value };
  } catch {
    return { ok: false, status: 400, error: 'invalid_json' };
  }
}
