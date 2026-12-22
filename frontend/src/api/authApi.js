import { api, saveToken, clearToken } from "./client.js";
import { clearUser } from "../utils/session.js";

// Backend roles -> roles used by your interface
const ROLES = { EMPLOYEE: "EMPLOYE", PROJECT_MANAGER: "CHEF", ADMIN: "ADMIN" };

// Same shape your pages already read: user.nom, user.email, user.role
function toSessionUser({ token, user }) {
  saveToken(token);
  return {
    id: user.id,
    nom: user.full_name,
    email: user.email,
    role: ROLES[user.role] ?? "EMPLOYE",
    token,
  };
}

// Real logout: forget the saved user AND the stored token
export function logout() {
  clearToken();
  clearUser();
}

// Login form: employee, project manager and admin
export async function loginUser({ email, mdp }) {
  try {
    const data = await api("/auth/login", {
      method: "POST",
      auth: false,
      body: { email: email.trim(), password: mdp },
    });
    return toSessionUser(data);
  } catch (err) {
    throw new Error(
      err.status === 401
        ? "E-mail ou mot de passe incorrect."
        : err.status === 403
          ? "Ce compte est désactivé."
          : err.message,
    );
  }
}

// Registration form: { nom, email, mdp, poste }
export async function registerEmployee({ nom, email, mdp, poste }) {
  try {
    const data = await api("/auth/register", {
      method: "POST",
      auth: false,
      body: {
        full_name: nom.trim(),
        email: email.trim(),
        password: mdp,
        job_title: poste.trim(),
      },
    });
    return toSessionUser(data);
  } catch (err) {
    throw new Error(
      err.status === 409
        ? "Un compte existe déjà avec cet e-mail."
        : err.message,
    );
  }
}
