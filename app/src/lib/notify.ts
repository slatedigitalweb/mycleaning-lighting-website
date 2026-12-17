import { SITE } from "./site";

/** Emails the owner through Web3Forms. Resolves true when Web3Forms accepted it. */
export async function emailOwner(subject: string, fields: Record<string, string>, replyTo?: string): Promise<boolean> {
  if (!SITE.web3formsKey) return false;
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: SITE.web3formsKey,
        subject,
        from_name: "My Cleaning & Lighting website",
        ...(replyTo ? { replyto: replyTo } : {}),
        ...fields,
      }),
    });
    const json = (await res.json().catch(() => null)) as { success?: boolean } | null;
    return Boolean(res.ok && json?.success);
  } catch {
    return false;
  }
}

/** Saves a design and photo on the backend. Returns the quote id, or null if it failed. */
export async function saveDesign(fd: FormData): Promise<string | null> {
  try {
    const res = await fetch(`${SITE.backend}/api/quotes`, { method: "POST", body: fd });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; id?: string | null } | null;
    return res.ok && json?.ok && json.id ? json.id : null;
  } catch {
    return null;
  }
}
