/** Lets the GitHub Pages site (mycleaningandlighting.com) send quotes to this backend. */
const ALLOWED = new Set(["https://mycleaningandlighting.com", "https://www.mycleaningandlighting.com"]);

export function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  if (!ALLOWED.has(origin)) return {};
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" };
}

export function withCors(request: Request, res: Response): Response {
  for (const [k, v] of Object.entries(corsHeaders(request))) res.headers.set(k, v);
  return res;
}
