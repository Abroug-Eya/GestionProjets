import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { getUser } from "../../utils/session.js";
import { logout as logoutUser } from "../../api/authApi.js";
import {
  ChefDataProvider,
  useChefData,
  initials,
} from "../../components/ChefData.jsx";
import { Icon } from "../../components/ChefUi.jsx";
import "./ChefDashboard.css";
import "./ChefTaches.css";

function Shell() {
  const navigate = useNavigate();
  const user = getUser();
  const { stats, search, setSearch } = useChefData();
  const percent = stats.taches
    ? Math.round((stats.terminees / stats.taches) * 100)
    : 0;

  const nom = user?.nom || "Chef de projet";
  const now = new Date();
  const jour = now.toLocaleDateString("fr-FR", { weekday: "long" });
  const dateTxt =
    now.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) +
    " · " +
    now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  const logout = () => {
    logoutUser();
    navigate("/login", { replace: true });
  };
  const link = ({ isActive }) => `cp-nav-btn ${isActive ? "on" : ""}`;

  return (
    <div className="cp">
      <aside className="cp-side">
        <div className="cp-brand">
          <div className="cp-logo">P</div>
          <div>
            <strong>Projets</strong>
            <small>Espace chef</small>
          </div>
        </div>

        <nav className="cp-nav" aria-label="Navigation principale">
          <p className="cp-nav-label">Pilotage</p>
          <NavLink to="/chef" end className={link}>
            <Icon name="home" size={16} /> Tableau de bord
          </NavLink>
          <NavLink to="/chef/taches" className={link}>
            <Icon name="tasks" size={16} /> Tâches
            {stats.enRetard > 0 && (
              <span className="cp-badge">{stats.enRetard}</span>
            )}
          </NavLink>
          <NavLink to="/chef/equipe" className={link}>
            <Icon name="users" size={16} /> Équipe
          </NavLink>
          <NavLink to="/chef/statistiques" className={link}>
            <Icon name="chart" size={16} /> Statistiques
          </NavLink>
          <NavLink to="/chef/ia" className={link}>
            <Icon name="spark" size={16} /> Assistant IA
          </NavLink>
        </nav>

        <div className="cp-quota">
          <small>Avancement global · {percent}%</small>
          <strong>
            {stats.terminees} <span>/ {stats.taches} tâches</span>
          </strong>
          <div className="cp-meter">
            <i style={{ width: `${percent}%` }} />
          </div>
        </div>
        <button className="cp-logout" onClick={logout}>
          <Icon name="out" size={15} /> Se déconnecter
        </button>
      </aside>

      <main className="cp-main">
        <header className="cp-top">
          <label className="cp-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              placeholder="Rechercher une tâche par titre"
              aria-label="Rechercher une tâche par titre"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="cp-date">
            <strong style={{ textTransform: "capitalize" }}>{jour}</strong>
            <small>{dateTxt}</small>
          </div>
          <button
            className="cp-round"
            aria-label="Nouvelle tâche"
            onClick={() => navigate("/chef/taches?nouvelle=1")}
          >
            <Icon name="plus" size={18} />
          </button>
          <button
            className="cp-round light"
            aria-label="Tâches en retard"
            onClick={() => navigate("/chef/taches?tab=retard")}
          >
            <Icon name="bell" size={16} />
          </button>
          <div className="cp-user">
            <div className="cp-avatar">{initials(nom)}</div>
            <div>
              <strong>{nom}</strong>
              <small>Chef de projet</small>
            </div>
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  );
}

export default function ChefLayout() {
  return (
    <ChefDataProvider>
      <Shell />
    </ChefDataProvider>
  );
}
