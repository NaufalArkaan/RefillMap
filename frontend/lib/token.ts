const TOKEN_KEY = "refillmap_access_token";

/**
 * Auth token storage using sessionStorage so the token is automatically
 * cleared when the browser tab/session closes.
 *
 * Security note (per RefillMap API spec §10):
 * For production deployments, an HttpOnly cookie BFF proxy is preferred.
 * For the decoupled UAS Next.js + Laravel Sanctum setup, sessionStorage
 * limits token lifetime to the active browser session and is cleared on logout.
 */
export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage quota/privacy mode failures gracefully
  }
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage failures
  }
}
