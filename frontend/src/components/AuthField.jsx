import { useId, useState } from "react";

/* Icônes SVG intégrées (aucune dépendance) */
const PATHS = {
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 018 0v3",
  job: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  eyeOff: "M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.9M6.6 7.6C3.9 9.4 2 12 2 12s4 7 10 7c1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 004.2 4.2",
};

function Svg({ name, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export default function AuthField({
  label, icon, type = "text", value, onChange, error, placeholder, autoComplete,
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="au-field">
      <label htmlFor={id} className="au-sr">{label}</label>
      <div className={`au-box ${error ? "has-error" : ""}`}>
        <Svg name={icon} />
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? label}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
        />
        {isPassword && (
          <button
            type="button"
            className="au-eye"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          >
            <Svg name={show ? "eyeOff" : "eye"} />
          </button>
        )}
      </div>
      {error && <small id={`${id}-err`} className="au-err" role="alert">{error}</small>}
    </div>
  );
}