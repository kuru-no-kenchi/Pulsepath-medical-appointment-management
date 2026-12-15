const TOKEN_KEY = "token";
const ROLE_KEY = "role";
const REMEMBER_ME_KEY = "rememberMe";
const AUTH_SESSION_HINT_KEY = "hasAuthSession";

export function readStoredAuth(): { token: string | null; role: string | null } {
  if (localStorage.getItem(REMEMBER_ME_KEY) === "true") {
    return {
      token: localStorage.getItem(TOKEN_KEY),
      role: localStorage.getItem(ROLE_KEY),
    };
  }

  // Drop pre-remember-me tokens that were always persisted in localStorage.
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  return {
    token: sessionStorage.getItem(TOKEN_KEY),
    role: sessionStorage.getItem(ROLE_KEY),
  };
}

export function storeAuth(token: string, role: string, rememberMe: boolean): void {
  clearStoredAuth();
  const storage = rememberMe ? localStorage : sessionStorage;
  if (rememberMe) localStorage.setItem(REMEMBER_ME_KEY, "true");
  localStorage.setItem(AUTH_SESSION_HINT_KEY, "true");
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(ROLE_KEY, role);
}

export function updateStoredAuth(token: string, role: string): void {
  const rememberMe = localStorage.getItem(REMEMBER_ME_KEY) === "true";
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(ROLE_KEY, role);
}

export function getStoredAccessToken(): string | null {
  return localStorage.getItem(REMEMBER_ME_KEY) === "true"
    ? localStorage.getItem(TOKEN_KEY)
    : sessionStorage.getItem(TOKEN_KEY);
}

export function hasAuthSessionHint(): boolean {
  return localStorage.getItem(AUTH_SESSION_HINT_KEY) === "true";
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(REMEMBER_ME_KEY);
  localStorage.removeItem(AUTH_SESSION_HINT_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(ROLE_KEY);
}
