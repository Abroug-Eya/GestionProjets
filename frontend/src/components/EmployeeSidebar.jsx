// src/pages/employee/EmployeeSidebar.jsx
// Sidebar partagée par le dashboard et la page Notifications.
// Les styles (.gd-side, .gd-nav-btn…) sont dans EmployeeDashboard.css.

const Icon = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const IHome = () => <Icon><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Icon>;
const IList = () => <Icon><path d="M9 6h12M9 12h12M9 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></Icon>;
const IFolder = () => <Icon><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></Icon>;
const IChart = () => <Icon><path d="M6 20V10M12 20V4M18 20v-7" /></Icon>;
const IBell = () => <Icon><path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 004 0" /></Icon>;
const ICal = () => <Icon><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icon>;
const IGear = () => <Icon><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></Icon>;
const ILogout = () => <Icon><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></Icon>;

// Les identifiants servent à onNavigate(id) : à toi de les relier à tes routes.
export const NAV = [
  { id: "home", label: "Aperçu", icon: <IHome /> },
  { id: "tasks", label: "Mes tâches", icon: <IList /> },
  { id: "projects", label: "Projets", icon: <IFolder /> },
  { id: "notifs", label: "Notifications", icon: <IBell /> },
  { id: "calendar", label: "Calendrier", icon: <ICal /> },
  { id: "stats", label: "Statistiques", icon: <IChart /> },
];

export default function EmployeeSidebar({
  displayName = "Employé",
  roleLabel = "Espace employé",
  active = "home",
  badge = 0,
  onNavigate,
  onLogout,
}) {
  const initial = displayName.trim().charAt(0).toUpperCase();

  return (
    <nav className="gd-side" aria-label="Navigation">
      <div className="gd-ws">
        <span className="gd-ws-av">{initial}</span>
        <div className="gd-ws-txt">
          <b>Espace de {displayName}</b>
          <small>{roleLabel}</small>
        </div>
      </div>

      <div className="gd-nav">
        {NAV.map((n) => (
          <button
            key={n.id}
            type="button"
            className={"gd-nav-btn" + (active === n.id ? " on" : "")}
            aria-current={active === n.id ? "page" : undefined}
            title={n.label}
            onClick={() => onNavigate?.(n.id)}
          >
            {n.icon}
            <span>{n.label}</span>
            {n.id === "notifs" && badge > 0 && (
              <em className="gd-badge" aria-label={`${badge} à traiter`}>{badge}</em>
            )}
          </button>
        ))}
      </div>

      <div className="gd-nav bottom">
        <button
          type="button"
          className={"gd-nav-btn" + (active === "settings" ? " on" : "")}
          aria-current={active === "settings" ? "page" : undefined}
          title="Paramètres"
          onClick={() => onNavigate?.("settings")}
        >
          <IGear />
          <span>Paramètres</span>
        </button>
        <button type="button" className="gd-nav-btn out" title="Se déconnecter" onClick={onLogout}>
          <ILogout />
          <span>Déconnexion</span>
        </button>
      </div>
    </nav>
  );
}