import { bindings } from "./bindings.server";

export function adminConfigured(): boolean {
  return Boolean(bindings().ADMIN_PASSWORD);
}

// Constant-time comparison of the x-admin-key header with the ADMIN_PASSWORD secret.
export async function isAdmin(request: Request): Promise<boolean> {
  const secret = bindings().ADMIN_PASSWORD;
  if (!secret) return false;
  const given = request.headers.get("x-admin-key") ?? "";
  if (!given) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(secret)),
    crypto.subtle.digest("SHA-256", enc.encode(given)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export function unauthorized(): Response {
  return Response.json(
    { ok: false, error: "unauthorized", configured: adminConfigured() },
    { status: 401 },
  );
}
