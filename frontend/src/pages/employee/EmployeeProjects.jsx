// src/pages/employee/EmployeeProjects.jsx
import { useEffect, useMemo, useState } from "react";
import "./EmployeeDashboard.css";
import "./EmployeeProjects.css";
import EmployeeSidebar from "../../components/EmployeeSidebar";

/* Forme attendue pour la prop `projects` :
   {
     id, name, description, chef, due: "2026-12-20",
     members: [{ id, name, role, me?: true }],
     tasks:   [{ id, title, status: "Non commencée" | "En cours" | "Terminée", due, mine?: true }]
   }
   L'avancement et le statut du projet sont calculés à partir des tâches. */
const DEMO_PROJECTS = [
  {
    id: 1,
    name: "Plateforme interne",
    description: "Application web de suivi des tâches pour les équipes : cahier des charges, maquettes et module de tâches.",
    chef: "Sana Ben Ali",
    due: "2026-12-20",
    members: [
      { id: 1, name: "Sana Ben Ali", role: "Chef de projet" },
      { id: 2, name: "Employé", role: "Développeur", me: true },
      { id: 3, name: "Youssef Trabelsi", role: "Développeur" },
      { id: 4, name: "Ines Gharbi", role: "Designer" },
    ],
    tasks: [
      { id: 1, title: "Rédiger le cahier des charges", status: "En cours", due: "2026-12-05", mine: true },
      { id: 2, title: "Maquette de la page d’inscription", status: "Terminée", due: "2026-11-20", mine: true },
      { id: 3, title: "Diagramme de classes", status: "Non commencée", due: "2026-11-25", mine: true },
      { id: 5, title: "Modèle de base de données", status: "En cours", due: "2026-12-10" },
      { id: 6, title: "Charte graphique de l’interface", status: "Terminée", due: "2026-11-18" },
    ],
  },
  {
    id: 2,
    name: "Application mobile",
    description: "Version mobile de la plateforme avec notifications et consultation des tâches hors ligne.",
    chef: "Sana Ben Ali",
    due: "2027-01-31",
    members: [
      { id: 1, name: "Sana Ben Ali", role: "Chef de projet" },
      { id: 2, name: "Employé", role: "Développeur", me: true },
      { id: 7, name: "Mehdi Khelifi", role: "Développeur mobile" },
    ],
    tasks: [
      { id: 4, title: "Tests unitaires du module tâches", status: "Non commencée", due: "2026-12-20", mine: true },
      { id: 7, title: "Écran de connexion", status: "Terminée", due: "2026-11-30" },
      { id: 8, title: "API des notifications", status: "En cours", due: "2026-12-18" },
      { id: 9, title: "Publication sur les stores", status: "Non commencée", due: "2027-01-25" },
    ],
  },
  {
    id: 3,
    name: "Site vitrine",
    description: "Refonte du site public de présentation de l’entreprise.",
    chef: "Karim Mansour",
    due: "2026-11-28",
    members: [
      { id: 8, name: "Karim Mansour", role: "Chef de projet" },
      { id: 2, name: "Employé", role: "Développeur", me: true },
    ],
    tasks: [
      { id: 10, title: "Intégrer la page d’accueil", status: "En cours", due: "2026-11-26", mine: true },
      { id: 11, title: "Rédiger les contenus", status: "Non commencée", due: "2026-11-27" },
    ],
  },
  {
    id: 4,
    name: "Charte graphique",
    description: "Définition de l’identité visuelle : couleurs, typographies et logo.",
    chef: "Karim Mansour",
    due: "2026-11-15",
    members: [
      { id: 8, name: "Karim Mansour", role: "Chef de projet" },
      { id: 2, name: "Employé", role: "Développeur", me: true },
      { id: 4, name: "Ines Gharbi", role: "Designer" },
    ],
    tasks: [
      { id: 12, title: "Choisir la palette de couleurs", status: "Terminée", due: "2026-11-05", mine: true },
      { id: 13, title: "Logo final", status: "Terminée", due: "2026-11-12" },
    ],
  },
];

const todayStr = () => new Date().toISOString().slice(0, 10);
const AVATAR_COLORS = ["#9db9ff", "#d9f56b", "#ffc48a", "#cdbcff", "#9fe6bf"];

const initials = (name) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

const statusClass = (s) =>
  s === "Terminée" ? "done" : s === "En cours" ? "doing" : "todo";

function metrics(p) {
  const total = p.tasks.length;
  const done = p.tasks.filter((t) => t.status === "Terminée").length;
  const mine = p.tasks.filter((t) => t.mine);
  const mineLeft = mine.filter((t) => t.status !== "Terminée").length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  let status = "En cours";
  if (total > 0 && done === total) status = "Terminé";
  else if (p.due && p.due < todayStr()) status = "En retard";
  return { total, done, pct, mine, mineLeft, status };
}

const STATUS_TONE = { "En cours": "doing", "En retard": "late", "Terminé": "done" };

/* ---------- Icônes ---------- */
const Icon = ({ children, size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const ISearch = () => <Icon><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></Icon>;
const IArrow = () => <Icon><path d="M7 17L17 7M8 7h9v9" /></Icon>;
const ICal = () => <Icon size={14}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icon>;
const ICheck = () => <Icon size={14}><path d="M5 12l5 5 9-10" /></Icon>;
const IUser = () => <Icon size={14}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></Icon>;

function Seg({ pct, tone = "lime", label }) {
  return (
    <div className="gd-seg" role="img" aria-label={`${label} : ${pct} pour cent`}>
      <i className={tone} style={{ width: `${pct}%` }} />
    </div>
  );
}

function Avatar({ name, index = 0, me }) {
  return (
    <span
      className={"pj-av" + (me ? " me" : "")}
      style={{ background: AVATAR_COLORS[index % AVATAR_COLORS.length] }}
      title={name + (me ? " (vous)" : "")}
    >
      {initials(name)}
    </span>
  );
}

/* ================= PAGE ================= */

export default function EmployeeProjects({
  displayName = "Employé",
  projects = DEMO_PROJECTS,
  unreadCount = 0,
  onOpenProject,   // (projectId)
  onOpenTask,      // (taskId, projectId)
  onNavigate,      // (id de la sidebar)
  onLogout,
  roleLabel = "Espace employé",
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("Tous");
  const [selectedId, setSelectedId] = useState(projects[0]?.id ?? null);

  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === selectedId)) {
      setSelectedId(projects[0].id);
    }
  }, [projects, selectedId]);

  const initial = displayName.trim().charAt(0).toUpperCase();

  const enriched = useMemo(() => projects.map((p) => ({ ...p, m: metrics(p) })), [projects]);

  const stats = useMemo(() => {
    const active = enriched.filter((p) => p.m.status !== "Terminé").length;
    const late = enriched.filter((p) => p.m.status === "En retard").length;
    const tasks = enriched.reduce((n, p) => n + p.m.total, 0);
    const done = enriched.reduce((n, p) => n + p.m.done, 0);
    const mineLeft = enriched.reduce((n, p) => n + p.m.mineLeft, 0);
    return {
      total: enriched.length,
      active,
      late,
      tasks,
      done,
      mineLeft,
      pct: tasks ? Math.round((done / tasks) * 100) : 0,
      activePct: enriched.length ? Math.round((active / enriched.length) * 100) : 0,
    };
  }, [enriched]);

  const shown = enriched.filter((p) => {
    const needle = q.trim().toLowerCase();
    const matchQ = (p.name + " " + p.description + " " + p.chef).toLowerCase().includes(needle);
    const matchF = filter === "Tous" || p.m.status === filter;
    return matchQ && matchF;
  });

  // Projet sélectionné : celui choisi s'il est encore affiché, sinon le premier
  const selected = shown.find((p) => p.id === selectedId) || shown[0] || null;

  const barTasks = selected
    ? [...selected.tasks].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 8)
    : [];

  return (
    <div className="gd-page">
      <div className="gd-bg" aria-hidden="true">
        <span className="tv" />
        <span className="table" />
      </div>

      <div className="gd-stage">
        <EmployeeSidebar
          displayName={displayName}
          roleLabel={roleLabel}
          active="projects"
          badge={unreadCount}
          onNavigate={onNavigate}
          onLogout={onLogout}
        />

        <main className="gd-main">
          <header className="gd-top">
            <div className="gd-hello">
              <h1>Mes projets,</h1>
              <p>
                {stats.active === 0
                  ? "aucun projet en cours"
                  : `${stats.active} projet${stats.active > 1 ? "s" : ""} en cours`}
              </p>
            </div>

            <div className="gd-tools">
              <label className="gd-search">
                <ISearch />
                <input
                  type="search"
                  name="recherche"
                  placeholder="Rechercher un projet"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>

              <select
                className="gd-filter"
                name="filtre"
                aria-label="Filtrer les projets"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option>Tous</option>
                <option>En cours</option>
                <option>En retard</option>
                <option>Terminé</option>
              </select>

              <span className="gd-me" title={displayName}>{initial}</span>
            </div>
          </header>

          <div className="gd-grid pj-grid">
            <section className="gd-tile">
              <div className="gd-tile-head"><span>Projets actifs</span><i className="gd-grip" /></div>
              <div className="gd-bigrow">
                <b className="gd-big">{stats.active}</b>
                <span className={"gd-chip" + (stats.late ? " warn" : "")}>
                  {stats.late} en retard
                </span>
              </div>
              <Seg pct={stats.activePct} tone="blue" label="Projets actifs" />
            </section>

            <section className="gd-tile">
              <div className="gd-tile-head"><span>Avancement global</span><i className="gd-grip" /></div>
              <div className="gd-bigrow">
                <b className="gd-big">{stats.pct}%</b>
                <span className="gd-chip">{stats.done} sur {stats.tasks} tâches</span>
              </div>
              <Seg pct={stats.pct} tone="lime" label="Avancement global" />
            </section>

            <section className="gd-tile gd-wide pj-listtile">
              <div className="gd-tile-head">
                <span>Tous les projets</span>
                <span className="gd-count">{shown.length} / {enriched.length}</span>
              </div>

              <div className="pj-cards">
                {shown.map((p) => {
                  const tone = STATUS_TONE[p.m.status];
                  const members = p.members || [];
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={"pj-card" + (selected?.id === p.id ? " on" : "")}
                      aria-pressed={selected?.id === p.id}
                      onClick={() => setSelectedId(p.id)}
                    >
                      <span className="pj-card-head">
                        <b>{p.name}</b>
                        <span className={"pj-st " + tone}>{p.m.status}</span>
                      </span>

                      <span className="pj-desc">{p.description}</span>

                      <span className="pj-chef"><IUser /> {p.chef}</span>

                      <span className="pj-prog">
                        <Seg pct={p.m.pct} tone={tone === "late" ? "blue" : "lime"} label={`Avancement de ${p.name}`} />
                        <b>{p.m.pct}%</b>
                      </span>

                      <span className="pj-meta">
                        <span><ICheck /> {p.m.done}/{p.m.total} tâches</span>
                        <span className={p.m.mineLeft ? "mine" : ""}>
                          <IUser /> {p.m.mineLeft} pour moi
                        </span>
                        <span className={tone === "late" ? "late" : ""}><ICal /> {p.due}</span>
                      </span>

                      <span className="pj-avs">
                        {members.slice(0, 4).map((m, i) => (
                          <Avatar key={m.id} name={m.name} index={i} me={m.me} />
                        ))}
                        {members.length > 4 && <span className="pj-more">+{members.length - 4}</span>}
                      </span>
                    </button>
                  );
                })}

                {shown.length === 0 && (
                  <p className="gd-empty pj-empty">
                    {enriched.length === 0
                      ? "Vous ne participez à aucun projet pour le moment."
                      : "Aucun projet ne correspond à votre recherche."}
                  </p>
                )}
              </div>
            </section>
          </div>
        </main>

        {/* ============ CARTES FLOTTANTES : projet sélectionné ============ */}
        <aside className="gd-right">
          <section className="gd-card blue">
            <div className="gd-tile-head">
              <span className="pj-clip">{selected ? selected.name : "Aucun projet"}</span>
              <i className="gd-grip" />
            </div>
            <div className="gd-bigrow"><b className="gd-big">{selected ? selected.m.pct : 0}%</b></div>
            <span className="gd-chip light">
              {selected ? `${selected.m.done} sur ${selected.m.total} tâches terminées` : "—"}
            </span>
            <div className="gd-taskbars" aria-label="Une barre par tâche du projet">
              {barTasks.map((t) => (
                <span
                  key={t.id}
                  title={`${t.title} (${t.status})`}
                  className={"gd-tb" + (t.status === "Terminée" ? " done" : "")}
                  style={{ height: t.status === "Terminée" ? "100%" : t.status === "En cours" ? "66%" : "40%" }}
                />
              ))}
            </div>
          </section>

          <section className="gd-card">
            <div className="gd-tile-head"><span>Équipe</span><i className="gd-grip" /></div>
            {selected ? (
              <ul className="pj-team">
                {(selected.members || []).map((m, i) => (
                  <li key={m.id}>
                    <Avatar name={m.name} index={i} me={m.me} />
                    <span className="pj-team-txt">
                      <b>{m.name}</b>
                      <small>{m.role}</small>
                    </span>
                    {m.me && <em className="pj-you">Vous</em>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="gd-first-title">Sélectionnez un projet.</p>
            )}
          </section>

          <section className="gd-card grow">
            <div className="gd-tile-head">
              <span>Mes tâches sur ce projet</span>
              <span className="gd-arrow"><IArrow /></span>
            </div>

            {selected && selected.m.mine.length > 0 ? (
              <ul className="pj-mytasks">
                {selected.m.mine.map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => onOpenTask?.(t.id, selected.id)}>
                      <i className={"gd-dot " + statusClass(t.status)} />
                      <span>
                        <b>{t.title}</b>
                        <small>{t.status} · {t.due}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="gd-first-title">
                {selected ? "Aucune tâche ne vous est assignée ici." : "Sélectionnez un projet."}
              </p>
            )}

            {selected && (
              <button type="button" className="gd-cta pj-open" onClick={() => onOpenProject?.(selected.id)}>
                Ouvrir le projet
              </button>
            )}
          </section>
        </aside>
      </div>

      <div className="gd-dock" aria-hidden="true"><i /><i className="long" /></div>
    </div>
  );
}