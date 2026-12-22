// src/pages/employee/EmployeeDashboard.jsx
import { useEffect, useMemo, useState } from "react";
import "./EmployeeDashboard.css";
import EmployeeSidebar from "../../components/EmployeeSidebar";

const STATUTS = ["Non commencée", "En cours", "Terminée"];
const MOIS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MOIS_LONGS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

// Données de démonstration : remplace-les en passant la prop `tasks`
const DEMO_TASKS = [
  {
    id: 1,
    title: "Rédiger le cahier des charges",
    project: "Plateforme interne",
    priority: "Haute",
    due: "2026-12-05",
    status: "En cours",
  },
  {
    id: 2,
    title: "Maquette de la page d’inscription",
    project: "Plateforme interne",
    priority: "Moyenne",
    due: "2026-11-20",
    status: "Terminée",
  },
  {
    id: 3,
    title: "Diagramme de classes",
    project: "Plateforme interne",
    priority: "Haute",
    due: "2026-11-25",
    status: "Non commencée",
  },
  {
    id: 4,
    title: "Tests unitaires du module tâches",
    project: "Application mobile",
    priority: "Faible",
    due: "2026-12-20",
    status: "Non commencée",
  },
];

const todayStr = () => new Date().toISOString().slice(0, 10);
const isLate = (t) => t.status !== "Terminée" && t.due < todayStr();
const statusClass = (s) =>
  s === "Terminée" ? "done" : s === "En cours" ? "doing" : "todo";

/* ---------- Icônes (SVG inline, aucune dépendance) ---------- */
const Icon = ({ children, size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);
const ISearch = () => (
  <Icon size={15}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" />
  </Icon>
);
const IArrow = () => (
  <Icon size={15}>
    <path d="M7 17L17 7M8 7h9v9" />
  </Icon>
);

/* ---------- Petits composants graphiques ---------- */

// Barre segmentée (comme « Delivery Rate » dans la vidéo)
function Seg({ pct, tone = "lime", label }) {
  return (
    <div
      className="gd-seg"
      role="img"
      aria-label={`${label} : ${pct} pour cent`}
    >
      <i className={tone} style={{ width: `${pct}%` }} />
    </div>
  );
}

// Anneau avec total au centre (comme « Messages By Type »)
function Donut({ parts, total }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div
      className="gd-donut"
      role="img"
      aria-label={`${total} tâches au total`}
    >
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} className="gd-donut-bg" />
        {total > 0 &&
          parts.map((p) => {
            const len = (p.value / total) * c;
            const el = (
              <circle
                key={p.label}
                cx="50"
                cy="50"
                r={r}
                className="gd-donut-seg"
                stroke={p.color}
                strokeDasharray={`${Math.max(len - 2, 0)} ${c}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 50 50)"
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <b>{total}</b>
    </div>
  );
}

// Courbe lissée (comme « Texts Sent »)
function Curve({ values }) {
  const W = 200,
    H = 84;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => ({
    x: (i * W) / (values.length - 1),
    y: H - 14 - (v / max) * (H - 30),
  }));
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const cx = (pts[i - 1].x + pts[i].x) / 2;
    d += ` C${cx},${pts[i - 1].y} ${cx},${pts[i].y} ${pts[i].x},${pts[i].y}`;
  }
  const last = pts[pts.length - 1];
  return (
    <svg className="gd-curve" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <defs>
        <linearGradient id="gdArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${W},${H} L0,${H} Z`} fill="url(#gdArea)" />
      <path
        d={d}
        fill="none"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last.x - 2} cy={last.y} r="3.4" fill="#fff" />
    </svg>
  );
}

/* ================= COMPOSANT PRINCIPAL ================= */

export default function EmployeeDashboard({
  displayName = "Employé",
  tasks: tasksProp,
  section = "home",
  initialOpenTaskId = null,
  unreadCount = 0,
  actionError = "",
  onStatusChange,
  onNavigate,
  onLogout,
  roleLabel = "Espace employé",
}) {
  const [tasks, setTasks] = useState(tasksProp || DEMO_TASKS);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("Tous");
  const [active, setActive] = useState(section);
  const [openId, setOpenId] = useState(initialOpenTaskId);

  useEffect(() => {
    if (tasksProp) setTasks(tasksProp);
  }, [tasksProp]);

  useEffect(() => {
    setActive(section);
  }, [section]);

  useEffect(() => {
    if (initialOpenTaskId != null) setOpenId(initialOpenTaskId);
  }, [initialOpenTaskId]);

  const initial = displayName.trim().charAt(0).toUpperCase();

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "Terminée").length;
    const doing = tasks.filter((t) => t.status === "En cours").length;
    const todo = total - done - doing;
    const late = tasks.filter(isLate).length;
    return {
      total,
      done,
      doing,
      todo,
      late,
      pct: total ? Math.round((done / total) * 100) : 0,
      doingPct: total ? Math.round((doing / total) * 100) : 0,
      remaining: total - done,
    };
  }, [tasks]);

  // Tâche prioritaire : retard d'abord, puis priorité, puis échéance
  const first = useMemo(() => {
    const weight = { Urgente: -1, Haute: 0, Moyenne: 1, Faible: 2 };
    return [...tasks]
      .filter((t) => t.status !== "Terminée")
      .sort(
        (a, b) =>
          Number(isLate(b)) - Number(isLate(a)) ||
          (weight[a.priority] ?? 3) - (weight[b.priority] ?? 3) ||
          a.due.localeCompare(b.due),
      )[0];
  }, [tasks]);

  // Tâches par mois de l'année en cours
  const { monthly, maxMonth, nowMonth, year } = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const counts = Array(12).fill(0);
    tasks.forEach((t) => {
      if (Number(t.due.slice(0, 4)) === y)
        counts[Number(t.due.slice(5, 7)) - 1] += 1;
    });
    return {
      monthly: counts,
      maxMonth: Math.max(1, ...counts),
      nowMonth: now.getMonth(),
      year: y,
    };
  }, [tasks]);

  // Charge des 8 prochaines semaines (tâches non terminées, retards inclus dans la semaine 1)
  const weekly = useMemo(() => {
    const start = new Date(todayStr()).getTime();
    const counts = Array(8).fill(0);
    tasks
      .filter((t) => t.status !== "Terminée")
      .forEach((t) => {
        const days = Math.floor((new Date(t.due).getTime() - start) / 86400000);
        counts[Math.min(7, Math.max(0, Math.floor(days / 7)))] += 1;
      });
    return counts;
  }, [tasks]);

  const shown = tasks.filter((t) => {
    const matchQ = (t.title + " " + t.project)
      .toLowerCase()
      .includes(q.trim().toLowerCase());
    const matchF =
      filter === "Tous" ||
      (filter === "En retard" ? isLate(t) : t.status === filter);
    return matchQ && matchF;
  });

  const changeStatus = (id, status) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    onStatusChange?.(id, status);
  };

  const barTasks = [...tasks]
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 8);
  const prioH = { Urgente: 100, Haute: 85, Moyenne: 62, Faible: 40 };

  return (
    <div className="gd-page">
      {/* Décor : pièce floutée + table, comme la vidéo */}
      <div className="gd-bg" aria-hidden="true">
        <span className="tv" />
        <span className="table" />
      </div>

      <div className="gd-stage">
        {/* ============ SIDEBAR (panneau incliné) + CONTENU ============ */}
        <EmployeeSidebar
          displayName={displayName}
          roleLabel={roleLabel}
          active={active}
          badge={unreadCount || stats.late}
          onNavigate={(id) => {
            setActive(id);
            onNavigate?.(id);
          }}
          onLogout={onLogout}
        />

        <main className="gd-main">
          {actionError && (
            <p className="gd-empty" role="alert" style={{ background: "rgba(255,100,100,.2)", borderRadius: 12, padding: "10px 14px", marginBottom: 10 }}>
              {actionError}
            </p>
          )}
          <header className="gd-top">
            <div className="gd-hello">
              <h1>Bonjour {displayName},</h1>
              <p>
                {active === "tasks"
                  ? "vos tâches assignées"
                  : active === "calendar"
                    ? "votre calendrier d’échéances"
                    : active === "stats"
                      ? "vos statistiques d’avancement"
                      : "voici votre journée"}
              </p>
            </div>

            <div className="gd-tools">
              <label className="gd-search">
                <ISearch />
                <input
                  type="search"
                  name="recherche"
                  placeholder="Rechercher une tâche"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>

              <select
                className="gd-filter"
                name="filtre"
                aria-label="Filtrer les tâches"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option>Tous</option>
                {STATUTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
                <option>En retard</option>
              </select>

              <button
                type="button"
                className="gd-me"
                title={`${displayName} — Mon profil`}
                onClick={() => onNavigate?.("settings")}
                style={{ border: 0, color: "#fff", cursor: "pointer" }}
              >
                {initial}
              </button>
            </div>
          </header>

          <div
            className="gd-grid"
            style={
              active === "tasks" || active === "calendar"
                ? { gridTemplateRows: "minmax(0, 1fr)" }
                : undefined
            }
          >
            {/* --- Avancement --- */}
            {(active === "home" || active === "stats") && (
              <section className="gd-tile">
                <div className="gd-tile-head">
                  <span>Avancement</span>
                  <i className="gd-grip" />
                </div>
                <div className="gd-bigrow">
                  <b className="gd-big">{stats.pct}%</b>
                  <span className="gd-chip">
                    {stats.done} sur {stats.total} terminées
                  </span>
                </div>
                <Seg pct={stats.pct} tone="lime" label="Avancement" />
              </section>
            )}

            {/* --- En cours --- */}
            {(active === "home" || active === "stats") && (
              <section className="gd-tile">
                <div className="gd-tile-head">
                  <span>En cours</span>
                  <i className="gd-grip" />
                </div>
                <div className="gd-bigrow">
                  <b className="gd-big">{stats.doing}</b>
                  <span className={"gd-chip" + (stats.late ? " warn" : "")}>
                    {stats.late} en retard
                  </span>
                </div>
                <Seg pct={stats.doingPct} tone="blue" label="Tâches en cours" />
              </section>
            )}

            {/* --- Liste des tâches --- */}
            {(active === "home" || active === "tasks") && (
              <section
                className="gd-tile gd-tile-list"
                style={active === "tasks" ? { gridColumn: "1 / -1" } : undefined}
              >
                <div className="gd-tile-head">
                  <span>Mes tâches</span>
                  <span className="gd-count">
                    {shown.length} / {tasks.length}
                  </span>
                </div>

                <div className="gd-list">
                  {shown.map((t) => {
                    const late = isLate(t);
                    return (
                      <article
                        key={t.id}
                        className={"gd-task" + (late ? " late" : "")}
                      >
                        <button
                          type="button"
                          className="gd-task-main"
                          aria-expanded={openId === t.id}
                          onClick={() => setOpenId(openId === t.id ? null : t.id)}
                        >
                          <i className={"gd-dot " + statusClass(t.status)} />
                          <span className="gd-task-txt">
                            <b>{t.title}</b>
                            <small>
                              {t.project} · {t.priority} · {t.due}
                              {late && <strong> · en retard</strong>}
                            </small>
                          </span>
                        </button>

                        <select
                          className={"gd-status " + statusClass(t.status)}
                          aria-label={`Statut de ${t.title}`}
                          value={t.status}
                          onChange={(e) => changeStatus(t.id, e.target.value)}
                        >
                          {STATUTS.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>

                        {openId === t.id && (
                          <div className="gd-task-detail">
                            <span>
                              Projet <b>{t.project}</b>
                            </span>
                            <span>
                              Priorité <b>{t.priority}</b>
                            </span>
                            <span>
                              Échéance <b>{t.due}</b>
                            </span>
                          </div>
                        )}
                      </article>
                    );
                  })}

                  {shown.length === 0 && (
                    <p className="gd-empty">
                      {tasks.length === 0
                        ? "Aucune tâche pour le moment."
                        : "Aucune tâche ne correspond à votre recherche."}
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* --- Répartition par statut --- */}
            {(active === "home" || active === "stats") && (
              <section className="gd-tile">
                <div className="gd-tile-head">
                  <span>Répartition par statut</span>
                  <i className="gd-grip" />
                </div>
                <div className="gd-split">
                  <Donut
                    total={stats.total}
                    parts={[
                      { label: "Terminée", value: stats.done, color: "#d9f56b" },
                      { label: "En cours", value: stats.doing, color: "#6f9bff" },
                      {
                        label: "Non commencée",
                        value: stats.todo,
                        color: "rgba(255,255,255,.7)",
                      },
                    ]}
                  />
                  <ul className="gd-legend">
                    <li>
                      <i style={{ background: "#d9f56b" }} />
                      Terminées<em>{stats.done}</em>
                    </li>
                    <li>
                      <i style={{ background: "#6f9bff" }} />
                      En cours<em>{stats.doing}</em>
                    </li>
                    <li>
                      <i style={{ background: "rgba(255,255,255,.7)" }} />
                      Non commencées<em>{stats.todo}</em>
                    </li>
                  </ul>
                </div>
              </section>
            )}

            {/* --- Tâches par mois --- */}
            {(active === "home" || active === "calendar" || active === "stats") && (
              <section className="gd-tile gd-wide">
                <div className="gd-tile-head">
                  <span>
                    {active === "calendar"
                      ? "Calendrier des échéances par mois"
                      : "Échéances par mois"}
                  </span>
                  <span className="gd-count">{year}</span>
                </div>
                <div className="gd-months">
                  {monthly.map((n, i) => (
                    <div
                      className="gd-month"
                      key={i}
                      title={`${n} tâche${n > 1 ? "s" : ""} en ${MOIS_LONGS[i]}`}
                    >
                      <span
                        className={
                          "gd-pillbar" +
                          (i === nowMonth ? " now" : "") +
                          (n ? " has" : "")
                        }
                        style={{
                          height: `${n ? 28 + (n / maxMonth) * 72 : 14}%`,
                        }}
                      />
                      <small>{MOIS[i]}</small>
                    </div>
                  ))}
                </div>
                {active === "calendar" && (
                  <div className="gd-list" style={{ marginTop: 14 }}>
                    {[...shown]
                      .sort((a, b) => a.due.localeCompare(b.due))
                      .map((t) => (
                        <article
                          key={t.id}
                          className={"gd-task" + (isLate(t) ? " late" : "")}
                        >
                          <div className="gd-task-main" style={{ cursor: "default" }}>
                            <i className={"gd-dot " + statusClass(t.status)} />
                            <span className="gd-task-txt">
                              <b>{t.title}</b>
                              <small>
                                {t.due} · {t.project} · {t.priority}
                              </small>
                            </span>
                          </div>
                          <span className="gd-chip">{t.status}</span>
                        </article>
                      ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </main>

        {/* ============ CARTES FLOTTANTES ============ */}
        <aside className="gd-right">
          <section className="gd-card blue">
            <div className="gd-tile-head">
              <span>Mon avancement</span>
              <i className="gd-grip" />
            </div>
            <div className="gd-bigrow">
              <b className="gd-big">{stats.pct}%</b>
            </div>
            <span className="gd-chip light">
              {stats.done} sur {stats.total} terminées
            </span>
            <div className="gd-taskbars" aria-label="Une barre par tâche">
              {barTasks.map((t) => (
                <span
                  key={t.id}
                  title={`${t.title} (${t.priority})`}
                  className={"gd-tb" + (t.status === "Terminée" ? " done" : "")}
                  style={{ height: `${prioH[t.priority] ?? 50}%` }}
                />
              ))}
            </div>
          </section>

          <section className="gd-card">
            <div className="gd-tile-head">
              <span>À faire en premier</span>
              <span className="gd-arrow">
                <IArrow />
              </span>
            </div>
            {first ? (
              <>
                <p className="gd-first-title">{first.title}</p>
                <div className="gd-tags">
                  <span className="hl">{first.priority}</span>
                  <span>{first.project}</span>
                  <span>{first.due}</span>
                </div>
                <button
                  type="button"
                  className="gd-cta"
                  onClick={() => {
                    setOpenId(first.id);
                    setFilter("Tous");
                    setQ("");
                  }}
                >
                  Voir les détails
                </button>
              </>
            ) : (
              <p className="gd-first-title">Tout est terminé. Bravo !</p>
            )}
          </section>

          <section className="gd-card grow">
            <div className="gd-tile-head">
              <span>Charge des 8 prochaines semaines</span>
              <i className="gd-grip" />
            </div>
            <div className="gd-bigrow">
              <b className="gd-big">{stats.remaining}</b>
              <span className="gd-chip light">à terminer</span>
            </div>
            <Curve values={weekly} />
          </section>
        </aside>
      </div>

      <div className="gd-dock" aria-hidden="true">
        <i />
        <i className="long" />
      </div>
    </div>
  );
}
