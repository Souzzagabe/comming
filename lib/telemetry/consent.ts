/** Chave e evento do aviso de cookies. A coleta só roda se o visitante escolheu "accepted". */
export const CONSENT_KEY = "gs-cookie-consent-v1";
export const CONSENT_EVENT = "gs-consent-change";

export function hasConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
}
