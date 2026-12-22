import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./AdminLogin.css";

const STEPS = ["Credentials", "Security Check", "Authentication"];
const STEP_DELAY = 300;

const Icon = {
  Lock: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  ),
  Unlock: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 7.5-2" />
    </svg>
  ),
  Check: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  Eye: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  EyeOff: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.4-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  ),
};

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export default function AdminLogin({ onLogin, onSubmit }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [step, setStep] = useState(0); // nombre d'étapes validées
  const [error, setError] = useState("");
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === "loading") return;

    if (!isEmail(email) || password.length < 6) {
      setError("Email ou mot de passe invalide.");
      setStatus("error");
      return;
    }

    setError("");
    setStatus("loading");
    setStep(0);

    // Animation des étapes (en parallèle de l'appel réel)
    STEPS.forEach((_, i) => {
      timers.current.push(setTimeout(() => setStep(i + 1), STEP_DELAY * (i + 1)));
    });

    try {
      // onSubmit({ email, password }) doit renvoyer l'utilisateur ou lever une erreur
      const [user] = await Promise.all([
        onSubmit ? onSubmit({ email, password }) : Promise.resolve({ email }),
        new Promise((r) => setTimeout(r, STEP_DELAY * STEPS.length + 200)),
      ]);

      setStatus("success");
      setTimeout(() => onLogin?.(user ?? { email }), 900);
    } catch (err) {
      timers.current.forEach(clearTimeout);
      setStep(0);
      setError(err.message || "Connexion impossible.");
      setStatus("error");
    }
  };

  const loading = status === "loading";
  const success = status === "success";
  const emailValid = isEmail(email);

  return (
    <div className="al-page">
      <div className={`al-card ${success ? "is-success" : ""}`}>
        {/* ---------- Panneau gauche ---------- */}
        <section className="al-left">
          {success ? (
            <div className="al-welcome">
              <span className="al-spinner" aria-hidden="true" />
              <h2>Welcome Back!</h2>
              <p>You&apos;ve successfully signed in.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <h1 className="al-title">Welcome Back</h1>
              <p className="al-subtitle">Sign in to continue to your account.</p>

              <label className="al-label" htmlFor="al-email">Email</label>
              <div className={`al-field ${emailValid ? "is-valid" : ""}`}>
                <input
                  id="al-email"
                  type="email"
                  autoComplete="username"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
                {emailValid && (
                  <span className="al-valid"><Icon.Check /></span>
                )}
              </div>

              <label className="al-label" htmlFor="al-password">Password</label>
              <div className="al-field">
                <input
                  id="al-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="al-eye"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <Icon.EyeOff /> : <Icon.Eye />}
                </button>
              </div>

              <p className="al-error" role="alert">{error}</p>

              <button type="submit" className="al-btn" disabled={loading}>
                {loading ? (
                  <>
                    <span className="al-btn-icon"><Icon.Lock /></span>
                    Authenticating...
                  </>
                ) : (
                  "Login"
                )}
              </button>

              <p className="al-signup">
                Espace employé ou chef ? <Link to="/login">Connexion standard</Link>
              </p>
            </form>
          )}
        </section>

        {/* ---------- Panneau droit ---------- */}
        <aside className="al-right" aria-live="polite">
          <div className={`al-orb ${loading ? "is-loading" : ""} ${success ? "is-done" : ""}`}>
            <span className="al-orb-dots" />
            <span className="al-orb-core">
              {success ? <Icon.Check /> : loading && step >= STEPS.length ? <Icon.Unlock /> : <Icon.Lock />}
            </span>
          </div>

          <ul className="al-steps">
            {STEPS.map((label, i) => (
              <li key={label} className={step > i ? "is-done" : ""}>
                <span className="al-step-dot">{step > i && <Icon.Check />}</span>
                {label}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}