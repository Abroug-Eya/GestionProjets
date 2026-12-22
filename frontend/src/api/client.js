import { clearUser, getUser } from "../utils/session.js";

const TOKEN_KEY = "gp_token";

// Token travels inside the saved user (user.token); localStorage is a fallback
// in case your saveUser() only keeps some fields.
export const saveToken = (token) =>
  token && sessionStorage.setItem(TOKEN_KEY, token);

export const clearToken = () => {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
};

const currentToken = () => {
  const user = getUser();
  if (!user) return null; // logged out
  return user.token || sessionStorage.getItem(TOKEN_KEY);
};

// api("/projects"), api("/tasks", { method: "POST", body: {...} })
export async function api(path, { method = "GET", body, auth = true } = {}) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = {};
  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  const token = currentToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Serveur injoignable. Vérifiez que le backend est démarré.",
    );
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    if (res.status === 401 && auth && token) {
      clearUser();
      clearToken();
      window.location.assign("/login");
    }
    const err = new Error(data?.message || data?.error || `Erreur ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}
