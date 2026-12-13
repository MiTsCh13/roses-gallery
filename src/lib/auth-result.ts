/**
 * Auth.js `signIn(..., { redirect: false })` wirft bei Fehlern nicht, sondern
 * liefert die Ziel-URL mit `?error=<Typ>` (z. B. `EmailSignin`, wenn der
 * Versand des Anmeldelinks scheitert). Liefert den Fehlertyp oder null.
 */
export function authErrorFromUrl(
  url: string | undefined | null,
): string | null {
  if (!url) return null;
  try {
    return new URL(url, "http://localhost").searchParams.get("error");
  } catch {
    return null;
  }
}
