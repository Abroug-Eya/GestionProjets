// src/pages/employee/EmployeeNotifications.jsx
import { useEffect, useMemo, useState } from "react";
import "./EmployeeDashboard.css";
import "./EmployeeNotifications.css";
import EmployeeSidebar from "../../components/EmployeeSidebar";

const minutesAgo = (n) => new Date(Date.now() - n * 60000).toISOString();

// Données de démonstration : remplace-les en passant la prop `notifications`
const DEMO = [
  { id: 1, type: "retard", title: "Tâche en retard", text: "« Diagramme de classes » devait être terminée le 2026-11-25.", date: minutesAgo(25), read: false, taskId: 3 },
  { id: 2, type: "echeance", title: "Échéance proche", text: "« Rédiger le cahier des charges » est à rendre le 2026-12-05.", date: minutesAgo(150), read: false, taskId: 1 },
  { id: 3, type: "commentaire", title: "Nouveau commentaire du chef de projet", text: "Pense à détailler les cas d’utilisation dans le cahier des charges.", date: minutesAgo(60 * 20), read: false, taskId: 1 },
  { id: 4, type: "assignation", title: "Nouvelle tâche assignée", text: "« Tests unitaires du module tâches » vous a été assignée (priorité faible).", date: minutesAgo(60 * 30), read: true, taskId: 4 },
  { id: 5, type: "statut", title: "Tâche validée", text: "« Maquette de la page d’inscription » a été validée par le chef de projet.", date: minutesAgo(60 * 24 * 4), read: true, taskId: 2 },
  { id: 6, type: "systeme", title: "Bienvenue sur la plateforme", text: "Votre espace employé est prêt. Suivez vos tâches et mettez à jour leur état.", date: minutesAgo(60 * 24 * 9), read: true },
];

/* ---------- Icônes ---------- */
const Icon = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const IAlert = () => <Icon><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18h.01" /></Icon>;
const IClock = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>;
const IChat = () => <Icon><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" /></Icon>;
const IClip = () => <Icon><rect x="6" y="4" width="12" height="17" rx="2" /><path d="M9 4h6v3H9zM9 12h6M9 16h4" /></Icon>;
const ICheck = () => <Icon><path d="M5 12l5 5 9-10" /></Icon>;
const IInfo = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5h.01" /></Icon>;
const ISearch = () => <Icon size={15}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></Icon>;
const IArrow = () => <Icon size={15}><path d="M7 17L17 7M8 7h9v9" /></Icon>;
const ITrash = () => <Icon size={16}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>;
const IMail = () => <Icon size={16}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></Icon>;

const TYPES = {
  retard: { label: "Retards", tone: "amber", icon: <IAlert /> },
  echeance: { label: "Échéances", tone: "blue", icon: <IClock /> },
  commentaire: { label: "Commentaires", tone: "white", icon: <IChat /> },
  assignation: { label: "Assignations", tone: "lime", icon: <IClip /> },
  statut: { label: "Validations", tone: "lime", icon: <ICheck /> },
  systeme: { label: "Système", tone: "white", icon: <IInfo /> },
};

const TABS = [
  { id: "all", label: "Toutes", test: () => true },
  { id: "unread", label: "Non lues", test: (n) => !n.read },
  { id: "deadlines", label: "Échéances", test: (n) => n.type === "echeance" || n.type === "retard" },
  { id: "tasks", label: "Tâches", test: (n) => n.type === "assignation" || n.type === "statut" },
  { id: "comments", label: "Commentaires", test: (n) => n.type === "commentaire" },
];

/* ---------- Utilitaires de date ---------- */
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

const groupLabel = (iso) => {
  const diff = Math.round((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86400000);
  if (diff <= 0) return "Aujourd’hui";
  if (diff === 1) return "Hier";
  if (diff < 7) return "Cette semaine";
  return "Plus ancien";
};

const ago = (iso) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "à l’instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} j`;
};

function Seg({ pct, label }) {
  return (
    <div className="gd-seg" role="img" aria-label={`${label} : ${pct} pour cent`}>
      <i className="blue" style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ================= PAGE ================= */

export default function EmployeeNotifications({
  displayName = "Employé",
  notifications: notifProp,
  actionError = "",
  onMarkRead,          // (id, read:boolean)
  onMarkAllRead,
  onDelete,            // (id)
  onOpenTask,          // (taskId)
  onPreferencesChange, // (prefs)
  onNavigate,          // (id de la sidebar)
  onLogout,
  roleLabel = "Espace employé",
}) {
  const [items, setItems] = useState(notifProp || DEMO);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [prefs, setPrefs] = useState({ echeance: true, assignation: true, commentaire: true, email: false });

  useEffect(() => {
    if (notifProp) setItems(notifProp);
  }, [notifProp]);

  const initial = displayName.trim().charAt(0).toUpperCase();

  const stats = useMemo(() => {
    const total = items.length;
    const unread = items.filter((n) => !n.read).length;
    const today = items.filter((n) => groupLabel(n.date) === "Aujourd’hui").length;
    const urgent = items.filter((n) => !n.read && (n.type === "retard" || n.type === "echeance")).length;
    return { total, unread, today, urgent, pct: total ? Math.round((unread / total) * 100) : 0 };
  }, [items]);

  const shown = useMemo(() => {
    const test = TABS.find((t) => t.id === tab).test;
    const needle = q.trim().toLowerCase();
    return [...items]
      .filter(test)
      .filter((n) => (n.title + " " + n.text).toLowerCase().includes(needle))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [items, tab, q]);

  // Groupes dans l'ordre : Aujourd'hui, Hier, Cette semaine, Plus ancien
  const groups = useMemo(() => {
    const out = [];
    shown.forEach((n) => {
      const label = groupLabel(n.date);
      let g = out.find((x) => x.label === label);
      if (!g) out.push((g = { label, list: [] }));
      g.list.push(n);
    });
    return out;
  }, [shown]);

  // À traiter en premier : retard, puis échéance, non lus
  const first = useMemo(
    () =>
      items.find((n) => !n.read && n.type === "retard") ||
      items.find((n) => !n.read && n.type === "echeance") ||
      null,
    [items]
  );

  // Barres par type (carte bleue)
  const byType = useMemo(
    () =>
      Object.keys(TYPES).map((k) => ({
        key: k,
        count: items.filter((n) => n.type === k).length,
        unread: items.filter((n) => n.type === k && !n.read).length,
      })),
    [items]
  );
  const maxType = Math.max(1, ...byType.map((b) => b.count));

  const setRead = (id, read) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read } : n)));
    onMarkRead?.(id, read);
  };
  const markAll = () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    onMarkAllRead?.();
  };
  const remove = (id) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
    onDelete?.(id);
  };
  const open = (n) => {
    if (!n.read) setRead(n.id, true);
    if (n.taskId != null) onOpenTask?.(n.taskId);
  };
  const togglePref = (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    onPreferencesChange?.(next);
  };

  const count = (id) => items.filter(TABS.find((t) => t.id === id).test).length;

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
          active="notifs"
          badge={stats.unread}
          onNavigate={onNavigate}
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
              <h1>Notifications,</h1>
              <p>
                {stats.unread === 0
                  ? "vous êtes à jour"
                  : `${stats.unread} non lue${stats.unread > 1 ? "s" : ""} à consulter`}
              </p>
            </div>

            <div className="gd-tools">
              <label className="gd-search">
                <ISearch />
                <input
                  type="search"
                  name="recherche"
                  placeholder="Rechercher une notification"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </label>

              <button type="button" className="nt-markall" onClick={markAll} disabled={stats.unread === 0}>
                <ICheck />
                Tout marquer comme lu
              </button>

              <span className="gd-me" title={displayName}>{initial}</span>
            </div>
          </header>

          <div className="gd-grid nt-grid">
            <section className="gd-tile">
              <div className="gd-tile-head"><span>Non lues</span><i className="gd-grip" /></div>
              <div className="gd-bigrow">
                <b className="gd-big">{stats.unread}</b>
                <span className="gd-chip">sur {stats.total} notifications</span>
              </div>
              <Seg pct={stats.pct} label="Notifications non lues" />
            </section>

            <section className="gd-tile">
              <div className="gd-tile-head"><span>Aujourd’hui</span><i className="gd-grip" /></div>
              <div className="gd-bigrow">
                <b className="gd-big">{stats.today}</b>
                <span className={"gd-chip" + (stats.urgent ? " warn" : "")}>
                  {stats.urgent} urgente{stats.urgent > 1 ? "s" : ""}
                </span>
              </div>
              <Seg pct={stats.total ? Math.round((stats.today / stats.total) * 100) : 0} label="Reçues aujourd’hui" />
            </section>

            <section className="gd-tile gd-wide nt-listtile">
              <div className="nt-tabs" role="tablist" aria-label="Filtrer les notifications">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    className={"nt-tab" + (tab === t.id ? " on" : "")}
                    onClick={() => setTab(t.id)}
                  >
                    {t.label}
                    <em>{count(t.id)}</em>
                  </button>
                ))}
              </div>

              <div className="nt-scroll">
                {groups.map((g) => (
                  <div className="nt-group" key={g.label}>
                    <h2>{g.label}</h2>
                    <ul>
                      {g.list.map((n) => {
                        const meta = TYPES[n.type] || TYPES.systeme;
                        return (
                          <li key={n.id} className={"nt-item " + meta.tone + (n.read ? "" : " unread")}>
                            <button type="button" className="nt-main" onClick={() => open(n)}>
                              <span className="nt-ico">{meta.icon}</span>
                              <span className="nt-body">
                                <b>{n.title}</b>
                                <small>{n.text}</small>
                                <em>{meta.label} · {ago(n.date)}</em>
                              </span>
                              {!n.read && <i className="nt-new" aria-label="Non lue" />}
                            </button>

                            <div className="nt-actions">
                              <button
                                type="button"
                                aria-label={n.read ? "Marquer comme non lue" : "Marquer comme lue"}
                                title={n.read ? "Marquer comme non lue" : "Marquer comme lue"}
                                onClick={() => setRead(n.id, !n.read)}
                              >
                                {n.read ? <IMail /> : <ICheck />}
                              </button>
                              <button type="button" aria-label="Supprimer" title="Supprimer" onClick={() => remove(n.id)}>
                                <ITrash />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}

                {shown.length === 0 && (
                  <p className="gd-empty">
                    {items.length === 0
                      ? "Aucune notification pour le moment."
                      : "Aucune notification ne correspond à ce filtre."}
                  </p>
                )}
              </div>
            </section>
          </div>
        </main>

        {/* ============ CARTES FLOTTANTES ============ */}
        <aside className="gd-right">
          <section className="gd-card blue">
            <div className="gd-tile-head"><span>Non lues</span><i className="gd-grip" /></div>
            <div className="gd-bigrow"><b className="gd-big">{stats.unread}</b></div>
            <span className="gd-chip light">sur {stats.total} notifications</span>
            <div className="gd-taskbars" aria-label="Notifications par type">
              {byType.filter((b) => b.count > 0).map((b) => (
                <span
                  key={b.key}
                  title={`${TYPES[b.key].label} : ${b.count} (${b.unread} non lue${b.unread > 1 ? "s" : ""})`}
                  className={"gd-tb" + (b.unread ? " done" : "")}
                  style={{ height: `${28 + (b.count / maxType) * 72}%` }}
                />
              ))}
            </div>
          </section>

          <section className="gd-card">
            <div className="gd-tile-head">
              <span>À traiter en premier</span>
              <span className="gd-arrow"><IArrow /></span>
            </div>
            {first ? (
              <>
                <p className="gd-first-title">{first.title}</p>
                <div className="gd-tags">
                  <span className="hl">{TYPES[first.type].label}</span>
                  <span>{ago(first.date)}</span>
                </div>
                <button type="button" className="gd-cta" onClick={() => open(first)}>
                  Voir la tâche
                </button>
              </>
            ) : (
              <p className="gd-first-title">Rien d’urgent pour le moment.</p>
            )}
          </section>

          <section className="gd-card grow">
            <div className="gd-tile-head"><span>Préférences</span><i className="gd-grip" /></div>
            <ul className="nt-prefs">
              {[
                ["echeance", "Rappels d’échéance"],
                ["assignation", "Nouvelles tâches"],
                ["commentaire", "Commentaires"],
                ["email", "Aussi par e-mail"],
              ].map(([key, label]) => (
                <li key={key}>
                  <span>{label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs[key]}
                    aria-label={label}
                    className={"nt-switch" + (prefs[key] ? " on" : "")}
                    onClick={() => togglePref(key)}
                  >
                    <i />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <div className="gd-dock" aria-hidden="true"><i /><i className="long" /></div>
    </div>
  );
}