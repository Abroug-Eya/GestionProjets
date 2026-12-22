import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Shards from "../../components/Shards.jsx";
import AuthField from "../../components/AuthField.jsx";
import { validateEmail } from "../../utils/validators.js";
import { saveUser } from "../../utils/session.js";
import { loginUser } from "../../api/authApi.js";
import "./auth.css";

// Après connexion, chaque rôle va vers son dashboard.
// Les comptes employés et chefs de projet sont créés par l'administrateur.
const ROLE_PATHS = {
  EMPLOYE: "/employee/dashboard",
  CHEF: "/chef",
  ADMIN: "/admin/dashboard",
};

export default function AuthPage() {
  const navigate = useNavigate();

  const [log, setLog] = useState({ email: "", mdp: "" });
  const [logErr, setLogErr] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const setL = (key) => (value) => setLog((f) => ({ ...f, [key]: value }));

  const submitLogin = async (e) => {
    e.preventDefault();
    const found = {
      email: validateEmail(log.email),
      mdp: log.mdp ? "" : "Le mot de passe est obligatoire.",
    };
    setLogErr(found);
    setFormError("");
    if (Object.values(found).some(Boolean)) return;

    setBusy(true);
    try {
      const user = await loginUser(log);
      saveUser(user);
      navigate(ROLE_PATHS[user.role] ?? ROLE_PATHS.EMPLOYE);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="au">
      <Shards />

      <section className="au-glass is-login">
        {/* ---------- Connexion (employé ou chef de projet) ---------- */}
        <form
          className="au-form au-form-login on"
          onSubmit={submitLogin}
          noValidate
        >
          <h1>Connexion</h1>
          <AuthField
            label="E-mail professionnel"
            icon="mail"
            type="email"
            autoComplete="email"
            value={log.email}
            onChange={setL("email")}
            error={logErr.email}
          />
          <AuthField
            label="Mot de passe"
            icon="lock"
            type="password"
            autoComplete="current-password"
            value={log.mdp}
            onChange={setL("mdp")}
            error={logErr.mdp}
          />
          {formError && (
            <p className="au-form-error" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" className="au-submit" disabled={busy}>
            {busy ? "Un instant…" : "Se connecter"}
          </button>
          <p className="au-alt">
            Employés et chefs de projet : utilisez l’e-mail et le mot de passe
            fournis par l’administrateur.
          </p>
        </form>

        {/* ---------- Panneau latéral ---------- */}
        <aside className="au-overlay">
          <div className="au-ov-text on">
            <h2>Bon retour !</h2>
            <p>
              Connectez-vous avec l’e-mail et le mot de passe fournis par votre
              administrateur pour accéder à votre espace.
            </p>
          </div>
        </aside>
      </section>
    </main>
  );
}
