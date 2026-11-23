// Small JSON client for the Dexoryn API (same origin, cookie session).
export class ApiError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export async function api(path, { method = "GET", body } = {}) {
  let r;
  try {
    r = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "network");
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, data.error || "generic");
  return data;
}

/** Pick a translated message for an API error, falling back to a generic one. */
export const errorText = (dict, err) => dict[err?.code] || dict.generic;
