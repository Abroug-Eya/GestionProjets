// src/pages/administrateur/AdminDashboard.jsx
import { useMemo, useRef, useState } from "react";
import "./AdminDashboard.css";

/* Formes attendues (toutes les props sont facultatives, des données de démo sont fournies) :
   users:    { id, name, email, role: "EMPLOYEE" | "CHEF" | "ADMIN", status?: "active"|"inactive"|"en congé", active, employeeId?, jobTitle?, department?, phone? }
   projects: { id, name, chefId, due: "2026-12-20", apiStatus? }
   tasks:    { id, title, projectId, assigneeId, status: "Non commencée" | "En cours" | "Terminée" | "Annulée", priority, due } */
const DEMO_USERS = [
  { id: 1, name: "Sana Ben Ali", email: "sana.benali@exemple.com", role: "CHEF", status: "active", active: true },
  { id: 2, name: "Karim Mansour", email: "karim.mansour@exemple.com", role: "CHEF", status: "active", active: true },
  { id: 3, name: "Leila Haddad", email: "leila.haddad@exemple.com", role: "CHEF", status: "inactive", active: false },
  { id: 4, name: "Employé", email: "employe@exemple.com", role: "EMPLOYEE", status: "active", active: true },
  { id: 5, name: "Youssef Trabelsi", email: "youssef.t@exemple.com", role: "EMPLOYEE", status: "active", active: true },
  { id: 6, name: "Ines Gharbi", email: "ines.gharbi@exemple.com", role: "EMPLOYEE", status: "active", active: true },
  { id: 7, name: "Mehdi Khelifi", email: "mehdi.k@exemple.com", role: "EMPLOYEE", status: "inactive", active: false },
  { id: 8, name: "Nour Chaabane", email: "nour.c@exemple.com", role: "EMPLOYEE", status: "active", active: true },
];
const DEMO_PROJECTS = [
  { id: 1, name: "Plateforme interne", chefId: 1, due: "2026-12-20" },
  { id: 2, name: "Application mobile", chefId: 1, due: "2027-01-31" },
  { id: 3, name: "Site vitrine", chefId: 2, due: "2026-11-28" },
  { id: 4, name: "Charte graphique", chefId: 2, due: "2026-11-15" },
];
const DEMO_TASKS = [
  { id: 1, title: "Rédiger le cahier des charges", projectId: 1, assigneeId: 4, status: "En cours", priority: "Haute", due: "2026-12-05" },
  { id: 2, title: "Maquette de la page d’inscription", projectId: 1, assigneeId: 4, status: "Terminée", priority: "Moyenne", due: "2026-11-20" },
  { id: 3, title: "Diagramme de classes", projectId: 1, assigneeId: 4, status: "Non commencée", priority: "Haute", due: "2026-11-25" },
  { id: 4, title: "Modèle de base de données", projectId: 1, assigneeId: 5, status: "En cours", priority: "Haute", due: "2026-12-10" },
  { id: 5, title: "Charte graphique de l’interface", projectId: 1, assigneeId: 6, status: "Terminée", priority: "Moyenne", due: "2026-11-18" },
  { id: 6, title: "Écran de connexion", projectId: 2, assigneeId: 5, status: "Terminée", priority: "Moyenne", due: "2026-11-30" },
  { id: 7, title: "API des notifications", projectId: 2, assigneeId: 5, status: "En cours", priority: "Haute", due: "2026-12-18" },
  { id: 8, title: "Tests unitaires du module tâches", projectId: 2, assigneeId: 4, status: "Non commencée", priority: "Faible", due: "2026-12-20" },
  { id: 9, title: "Intégrer la page d’accueil", projectId: 3, assigneeId: 8, status: "En cours", priority: "Haute", due: "2026-11-26" },
  { id: 10, title: "Rédiger les contenus", projectId: 3, assigneeId: 6, status: "Non commencée", priority: "Moyenne", due: "2026-11-27" },
  { id: 11, title: "Choisir la palette de couleurs", projectId: 4, assigneeId: 6, status: "Terminée", priority: "Moyenne", due: "2026-11-05" },
  { id: 12, title: "Logo final", projectId: 4, assigneeId: 8, status: "Terminée", priority: "Faible", due: "2026-11-12" },
];

const today = () => new Date().toISOString().slice(0, 10);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const initials = (n) =>
  String(n || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

const COLORS = ["#ff7a9c", "#7da4ff", "#6fe0a8", "#ffc15c", "#c7a8ff"];
const RING = ["#ff6b8b", "#6f9bff", "#5fe3a1"];
const taskLate = (t) =>
  t.status !== "Terminée" &&
  t.status !== "Annulée" &&
  Boolean(t.due) &&
  t.due < today();

const TABS = [
  { id: "overview", label: "Aperçu" },
  { id: "users", label: "Utilisateurs" },
  { id: "projects", label: "Projets" },
  { id: "tasks", label: "Tâches" },
];

const ROLE_LABEL = {
  ADMIN: "Admin",
  CHEF: "Chef de projet",
  EMPLOYEE: "Employé",
};

const ROLE_SHORT = {
  ADMIN: "Admin",
  CHEF: "Chef",
  EMPLOYEE: "Employé",
};

const STATUS_LABEL = {
  active: "Actif",
  inactive: "Inactif",
  "en congé": "En congé",
};

/* ---------- Icônes ---------- */
const Ic = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const IHome = () => <Ic><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></Ic>;
const IUsers = () => <Ic><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .6 3.5 2.3 3.5 5.2" /></Ic>;
const IFolder = () => <Ic><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></Ic>;
const IList = () => <Ic><path d="M9 6h12M9 12h12M9 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></Ic>;
const IBell = () => <Ic><path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 004 0" /></Ic>;
const IGear = () => <Ic><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" /></Ic>;
const ILogout = () => <Ic><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></Ic>;
const ISearch = () => <Ic size={16}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></Ic>;
const IMail = () => <Ic size={15}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></Ic>;
const IPlus = () => <Ic size={20}><path d="M12 5v14M5 12h14" /></Ic>;
const IChev = () => <Ic size={14}><path d="M6 9l6 6 6-6" /></Ic>;
const ISend = () => <Ic size={15}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" /></Ic>;
const IEye = () => <Ic size={16}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></Ic>;
const IEyeOff = () => <Ic size={16}><path d="M3 3l18 18" /><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.4-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></Ic>;

function PasswordField({ value, onChange, placeholder, disabled, name, autoComplete = "new-password" }) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: "relative", display: "grid" }}>
      <input
        type={show ? "text" : "password"}
        name={name}
        value={value}
        placeholder={placeholder}
        onChange={onChange}
        disabled={disabled}
        autoComplete={autoComplete}
        style={{ paddingRight: 38 }}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        disabled={disabled}
        aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        title={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        style={{
          position: "absolute",
          right: 6,
          top: "50%",
          transform: "translateY(-50%)",
          display: "grid",
          placeItems: "center",
          width: 28,
          height: 28,
          padding: 0,
          border: "none",
          borderRadius: 8,
          background: "transparent",
          color: "var(--ink-2)",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
      >
        {show ? <IEyeOff /> : <IEye />}
      </button>
    </div>
  );
}

function Avatar({ name, index = 0, size = 40, dot }) {
  const safeIndex = Math.max(index, 0);
  return (
    <span className="ad-av" style={{ width: size, height: size, background: COLORS[safeIndex % COLORS.length], fontSize: size * 0.34 }}>
      {initials(name)}
      {dot !== undefined && <i className={"ad-dot " + (dot ? "on" : "off")} />}
    </span>
  );
}

function Ring({ value, color }) {
  const r = 34, c = 2 * Math.PI * r;
  return (
    <div className="ad-ring" role="img" aria-label={`${value} pour cent`}>
      <svg viewBox="0 0 90 90">
        <circle cx="45" cy="45" r={r} className="bg" />
        <circle cx="45" cy="45" r={r} className="fg" stroke={color}
          strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} transform="rotate(-90 45 45)" />
      </svg>
      <b>{value}%</b>
    </div>
  );
}

function Pills({ options, value, onChange }) {
  return (
    <div className="ad-pills" role="group">
      {options.map((o) => (
        <button key={o} type="button" className={o === value ? "on" : ""} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

/* ================= PAGE ================= */

export default function AdminDashboard({
  displayName = "Admin",
  currentUserId,
  profile,
  users: usersProp,
  projects: projectsProp,
  tasks = DEMO_TASKS,
  notifCount,
  loading = false,
  error = "",
  onReload,
  onInvite,         // ({ name, email, password, role, jobTitle }) => void | string | Promise
  onToggleActive,   // (userId, active)
  onChangeStatus,   // (user, nextStatus) => Promise
  onDeleteUser,     // (user) => Promise
  onDeleteProject,  // (project) => Promise
  onUpdateProfile,  // ({ full_name, email, password? }) => Promise
  onNavigate,       // optional override ("notifs" | "settings")
  onLogout,
  workspaceName = "Gestion de projet",
  workspaceSub = "Administration",
}) {
  const [localUsers, setLocalUsers] = useState(DEMO_USERS);
  const [localProjects, setLocalProjects] = useState(DEMO_PROJECTS);
  const users = usersProp ?? localUsers;
  const projects = projectsProp ?? localProjects;
  const [tab, setTab] = useState("overview");
  const [q, setQ] = useState("");
  const [userFilter, setUserFilter] = useState("Tous");
  const [projFilter, setProjFilter] = useState("Tous");
  const [taskFilter, setTaskFilter] = useState("Toutes");
  const [selectedId, setSelectedId] = useState(null);
  const [menu, setMenu] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "EMPLOYEE", jobTitle: "" });
  const [msg, setMsg] = useState(null);
  const [userActionMsg, setUserActionMsg] = useState(null);
  const [projectActionMsg, setProjectActionMsg] = useState(null);
  const [busyInvite, setBusyInvite] = useState(false);
  const [busyUserAction, setBusyUserAction] = useState(false);
  const [busyProjectAction, setBusyProjectAction] = useState(false);

  const [profDraft, setProfDraft] = useState({});
  const [profMsg, setProfMsg] = useState(null);
  const [busyProf, setBusyProf] = useState(false);

  const profForm = {
    full_name: profDraft.full_name ?? (profile?.full_name || displayName || ""),
    email: profDraft.email ?? (profile?.email || ""),
    password: profDraft.password ?? "",
  };

  const nameRef = useRef(null);

  const needle = q.trim().toLowerCase();
  const userById = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u])), [users]);
  const idx = (id) => users.findIndex((u) => u.id === id);

  /* ----- Données calculées ----- */
  const projs = useMemo(() => projects.map((p) => {
    const ts = tasks.filter((t) => t.projectId === p.id);
    const done = ts.filter((t) => t.status === "Terminée").length;
    let status = "En cours";
    if (p.apiStatus === "completed" || (ts.length > 0 && done === ts.length)) status = "Terminé";
    else if (p.apiStatus === "cancelled") status = "Annulé";
    else if (p.due && p.due < today()) status = "En retard";
    else if (p.apiStatus === "planned") status = "Planifié";
    return { ...p, total: ts.length, done, pct: pct(done, ts.length), status, chef: userById[p.chefId] };
  }), [projects, tasks, userById]);

  const stats = useMemo(() => {
    const done = tasks.filter((t) => t.status === "Terminée").length;
    return {
      users: users.length,
      active: users.filter((u) => u.active).length,
      chefs: users.filter((u) => u.role === "CHEF").length,
      running: projs.filter((p) => p.status !== "Terminé" && p.status !== "Annulé").length,
      lateProjects: projs.filter((p) => p.status === "En retard").length,
      lateTasks: tasks.filter(taskLate).length,
      done, total: tasks.length, pct: pct(done, tasks.length),
    };
  }, [users, projs, tasks]);

  const chefCards = useMemo(() =>
    users.filter((u) => u.role === "CHEF").map((u) => {
      const ps = projs.filter((p) => p.chefId === u.id);
      const total = ps.reduce((n, p) => n + p.total, 0);
      const done = ps.reduce((n, p) => n + p.done, 0);
      return { ...u, projects: ps.length, total, done, pct: pct(done, total) };
    }).sort((a, b) => b.projects - a.projects).slice(0, 3), [users, projs]);

  const ranking = useMemo(() =>
    users.filter((u) => u.role === "EMPLOYEE" && u.active).map((u) => {
      const mine = tasks.filter((t) => t.assigneeId === u.id);
      const done = mine.filter((t) => t.status === "Terminée").length;
      return { ...u, assigned: mine.length, done, rate: pct(done, mine.length) };
    }).sort((a, b) => b.rate - a.rate || b.assigned - a.assigned).slice(0, 5), [users, tasks]);

  const selected = users.find((u) => u.id === selectedId) || null;
  const computedNotifCount = notifCount ?? stats.lateProjects + stats.lateTasks;

  const lateProjectAlerts = useMemo(
    () => projs.filter((p) => p.status === "En retard"),
    [projs],
  );
  const lateTaskAlerts = useMemo(
    () => tasks.filter(taskLate),
    [tasks],
  );

  /* ----- Actions ----- */
  const applyStatus = async (u, nextStatus) => {
    setUserActionMsg(null);
    if (String(u.id) === String(currentUserId) && nextStatus === "inactive") {
      setUserActionMsg({ ok: false, text: "Vous ne pouvez pas désactiver votre propre compte administrateur." });
      return;
    }

    const prevStatus = u.status || (u.active ? "active" : "inactive");
    const nextActive = nextStatus !== "inactive";

    if (!usersProp) {
      setLocalUsers((prev) =>
        prev.map((x) => (x.id === u.id ? { ...x, status: nextStatus, active: nextActive } : x)),
      );
    }

    try {
      if (onChangeStatus) {
        await onChangeStatus(u, nextStatus);
      } else {
        onToggleActive?.(u.id, nextActive);
      }
      setUserActionMsg({
        ok: true,
        text: `Statut mis à jour pour ${u.name} (${STATUS_LABEL[nextStatus] || nextStatus}).`,
      });
    } catch (ex) {
      if (!usersProp) {
        setLocalUsers((prev) =>
          prev.map((x) =>
            x.id === u.id ? { ...x, status: prevStatus, active: prevStatus !== "inactive" } : x,
          ),
        );
      }
      setUserActionMsg({ ok: false, text: ex?.message || "Impossible de modifier le statut." });
    }
  };

  const toggleActive = (u) => {
    const nextStatus = u.active ? "inactive" : "active";
    return applyStatus(u, nextStatus);
  };

  const handleDelete = async (u) => {
    setUserActionMsg(null);
    if (u.role === "ADMIN" || String(u.id) === String(currentUserId)) {
      setUserActionMsg({ ok: false, text: "Un compte administrateur ne peut pas être supprimé." });
      return;
    }
    if (!window.confirm(`Supprimer le compte de ${u.name} (${u.email}) ?`)) return;

    setBusyUserAction(true);
    try {
      if (onDeleteUser) {
        await onDeleteUser(u);
      } else {
        setLocalUsers((prev) => prev.filter((x) => x.id !== u.id));
      }
      setSelectedId(null);
      setUserActionMsg({ ok: true, text: `Compte supprimé : ${u.name}.` });
    } catch (ex) {
      setUserActionMsg({ ok: false, text: ex?.message || "Impossible de supprimer ce compte." });
    } finally {
      setBusyUserAction(false);
    }
  };

  const handleDeleteProject = async (p) => {
    setProjectActionMsg(null);
    if (!window.confirm(`Supprimer le projet « ${p.name} » ?`)) return;

    setBusyProjectAction(true);
    try {
      if (onDeleteProject) {
        await onDeleteProject(p);
      } else {
        setLocalProjects((prev) => prev.filter((x) => x.id !== p.id));
      }
      setProjectActionMsg({ ok: true, text: `Projet supprimé : ${p.name}.` });
    } catch (ex) {
      const msgText =
        ex?.status === 409 || /still has tasks/i.test(ex?.message || "")
          ? "Impossible de supprimer ce projet : il contient encore des tâches."
          : ex?.message || "Impossible de supprimer ce projet.";
      setProjectActionMsg({ ok: false, text: msgText });
    } finally {
      setBusyProjectAction(false);
    }
  };

  const submitInvite = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const password = form.password;
    const jobTitle = form.jobTitle.trim();

    if (name.length < 2) return setMsg({ ok: false, text: "Le nom doit contenir au moins 2 caractères." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setMsg({ ok: false, text: "Adresse e-mail invalide." });
    if (onInvite && password.length < 8) {
      return setMsg({ ok: false, text: "Le mot de passe doit contenir au moins 8 caractères." });
    }
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      return setMsg({ ok: false, text: "Cet e-mail existe déjà." });

    setBusyInvite(true);
    try {
      const res = await onInvite?.({ name, email, password, role: form.role, jobTitle });
      if (typeof res === "string") return setMsg({ ok: false, text: res });
      if (!onInvite) {
        const id = users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1;
        setLocalUsers((prev) => [...prev, { id, name, email, role: form.role, status: "active", active: true, jobTitle }]);
      }
      setForm({ name: "", email: "", password: "", role: "EMPLOYEE", jobTitle: "" });
      setMsg({ ok: true, text: `Compte créé pour ${email}.` });
      setTimeout(() => setMsg(null), 3500);
    } catch (ex) {
      setMsg({ ok: false, text: ex?.message || "Échec de la création du compte." });
    } finally {
      setBusyInvite(false);
    }
  };

  const submitProfile = async (e) => {
    e.preventDefault();
    const full_name = profForm.full_name.trim();
    const email = profForm.email.trim();
    const password = profForm.password;

    if (full_name.length < 2) return setProfMsg({ ok: false, text: "Le nom est obligatoire." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setProfMsg({ ok: false, text: "Adresse e-mail invalide." });
    if (password && password.length < 8) {
      return setProfMsg({ ok: false, text: "Le nouveau mot de passe doit contenir au moins 8 caractères." });
    }

    setBusyProf(true);
    setProfMsg(null);
    try {
      await onUpdateProfile?.({
        full_name,
        email,
        ...(password ? { password } : {}),
      });
      setProfDraft({});
      setProfMsg({ ok: true, text: "Profil administrateur mis à jour." });
    } catch (ex) {
      setProfMsg({ ok: false, text: ex?.message || "Impossible de mettre à jour le profil." });
    } finally {
      setBusyProf(false);
    }
  };

  const quickAdd = () => {
    setTab("overview");
    setTimeout(() => nameRef.current?.focus(), 50);
  };

  /* ----- Listes filtrées ----- */
  const shownUsers = users.filter((u) =>
    (userFilter === "Tous" ||
      (userFilter === "Employés" && u.role === "EMPLOYEE") ||
      (userFilter === "Chefs" && u.role === "CHEF") ||
      (userFilter === "Admins" && u.role === "ADMIN") ||
      (userFilter === "En congé" && u.status === "en congé") ||
      (userFilter === "Inactifs" && !u.active)) &&
    (u.name + " " + u.email + " " + (u.jobTitle || "")).toLowerCase().includes(needle));

  const shownProjs = projs.filter((p) =>
    (projFilter === "Tous" || p.status === projFilter) &&
    (p.name + " " + (p.chef?.name || "")).toLowerCase().includes(needle));

  const shownTasks = tasks.filter((t) =>
    (taskFilter === "Toutes" || (taskFilter === "En retard" ? taskLate(t) : t.status === taskFilter)) &&
    (t.title + " " + (userById[t.assigneeId]?.name || "") + " " + (projs.find((p) => p.id === t.projectId)?.name || "")).toLowerCase().includes(needle));

  const railItems = [
    { id: "overview", label: "Aperçu", icon: <IHome />, tab: "overview" },
    { id: "users", label: "Utilisateurs", icon: <IUsers />, tab: "users" },
    { id: "projects", label: "Projets", icon: <IFolder />, badge: stats.lateProjects, tab: "projects" },
    { id: "tasks", label: "Tâches", icon: <IList />, badge: stats.lateTasks, tab: "tasks" },
    { id: "notifs", label: "Notifications", icon: <IBell />, badge: computedNotifCount, tab: "notifs", nav: "notifs" },
    { id: "settings", label: "Paramètres", icon: <IGear />, tab: "settings", nav: "settings" },
  ];

  return (
    <div className="ad-page">
      <div className="ad-bg" aria-hidden="true"><span className="tv" /><span className="table" /></div>

      {/* ============ RAIL D'ICÔNES FLOTTANT ============ */}
      <nav className="ad-rail" aria-label="Navigation">
        {railItems.map((r) => (
          <button
            key={r.id}
            type="button"
            className={"ad-rb" + (r.tab === tab ? " on" : "")}
            data-label={r.label}
            aria-label={r.label}
            aria-current={r.tab === tab ? "page" : undefined}
            onClick={() => {
              if (r.nav && onNavigate) onNavigate(r.nav);
              else setTab(r.tab);
            }}
          >
            {r.icon}
            {r.badge > 0 && <em>{r.badge}</em>}
          </button>
        ))}
        <span className="ad-rail-sep" />
        <span className="ad-rail-me" title={displayName}>{displayName.trim().charAt(0).toUpperCase() || "A"}</span>
        <button type="button" className="ad-rb out" data-label="Se déconnecter" aria-label="Se déconnecter" onClick={onLogout}>
          <ILogout />
        </button>
      </nav>

      {/* ============ PANNEAU PRINCIPAL ============ */}
      <main className="ad-panel">
        <header className="ad-top">
          <div className="ad-ws">
            <span className="ad-ws-logo"><i /></span>
            <div>
              <b>{workspaceName}</b>
              <small>{workspaceSub}</small>
            </div>
          </div>

          <label className="ad-search">
            <span className="ad-orb" aria-hidden="true" />
            <input type="search" name="recherche" placeholder="Rechercher un utilisateur, un projet, une tâche…"
              value={q} onChange={(e) => setQ(e.target.value)} />
            <ISearch />
          </label>

          <div className="ad-me">
            <button type="button" className="ad-me-btn" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <span>Bonjour, {displayName}</span>
              <Avatar name={displayName} index={1} size={32} />
              <IChev />
            </button>
            {menu && (
              <div className="ad-menu" role="menu">
                {onReload && (
                  <button type="button" role="menuitem" onClick={() => { setMenu(false); onReload(); }}>
                    Actualiser
                  </button>
                )}
                <button type="button" role="menuitem" onClick={onLogout}><ILogout /> Se déconnecter</button>
              </div>
            )}
          </div>
        </header>

        <div className="ad-content">
          {error && (
            <p className="ad-flash" role="alert">
              {error}{" "}
              {onReload && (
                <button type="button" onClick={onReload} style={{ marginLeft: 8, textDecoration: "underline", background: "none", border: "none", color: "inherit", cursor: "pointer", fontWeight: 700 }}>
                  Réessayer
                </button>
              )}
            </p>
          )}
          {loading && <p className="ad-empty">Chargement des données…</p>}

          {/* ---------------- APERÇU ---------------- */}
          {tab === "overview" && (
            <>
              <div className="ad-stats">
                <section className="ad-tile ad-stat">
                  <span className="ad-stat-ico"><IUsers /></span>
                  <div><small>Utilisateurs</small><b>{stats.users}</b>
                    <em>{stats.active} actifs · {stats.chefs} chefs de projet</em></div>
                </section>
                <section className="ad-tile ad-stat">
                  <span className="ad-stat-ico warn"><IFolder /></span>
                  <div><small>Projets en cours</small><b>{stats.running}</b>
                    <em>{stats.lateProjects} en retard</em></div>
                </section>
                <section className="ad-tile ad-stat">
                  <span className="ad-stat-ico ok"><IList /></span>
                  <div><small>Avancement global</small><b>{stats.pct}%</b>
                    <em>{stats.done} sur {stats.total} tâches</em></div>
                </section>
              </div>

              <div className="ad-cards">
                {chefCards.map((c, i) => (
                  <section className="ad-tile ad-person" key={c.id}>
                    <header>
                      <Avatar name={c.name} index={idx(c.id)} size={42} dot={c.active} />
                      <div><b>{c.name}</b><small>Chef de projet</small></div>
                      <span className={"ad-chip " + (c.status === "en congé" ? "away" : c.active ? "ok" : "away")}>
                        {STATUS_LABEL[c.status] || (c.active ? "Actif" : "Inactif")}
                      </span>
                    </header>
                    <Ring value={c.pct} color={RING[i % 3]} />
                    <p className="ad-cap">{c.done} tâches terminées sur {c.total}</p>
                    <div className="ad-trio">
                      <span><small>Projets</small><b>{c.projects}</b></span>
                      <span><small>Tâches</small><b>{c.total}</b></span>
                      <span><small>Terminées</small><b>{c.done}</b></span>
                    </div>
                    <a className="ad-btn" href={`mailto:${c.email}`}><IMail /> Contacter</a>
                  </section>
                ))}
                {chefCards.length === 0 && <p className="ad-empty">Aucun chef de projet pour le moment.</p>}
              </div>

              <div className="ad-bottom">
                <section className="ad-tile ad-board">
                  <h2>Classement des employés</h2>
                  <p className="ad-sub">Taux de tâches terminées</p>
                  <ol>
                    {ranking.map((r, i) => (
                      <li key={r.id}>
                        <span className="rk">{i + 1}</span>
                        <Avatar name={r.name} index={idx(r.id)} size={28} />
                        <div className="bar" role="img" aria-label={`${r.name} : ${r.rate} pour cent`}>
                          <i style={{ width: `${Math.max(r.rate, 3)}%`, background: `linear-gradient(90deg, ${COLORS[i % 5]}66, ${COLORS[i % 5]})` }} />
                        </div>
                        <b>{r.rate}%</b>
                      </li>
                    ))}
                    {ranking.length === 0 && <li className="ad-empty">Aucun employé actif.</li>}
                  </ol>
                </section>

                <section className="ad-tile ad-invite">
                  <h2>Créer un compte</h2>
                  <form onSubmit={submitInvite} noValidate>
                    <label>Nom
                      <input ref={nameRef} type="text" name="nom" value={form.name} placeholder="Nom complet"
                        onChange={(e) => setForm({ ...form, name: e.target.value })} disabled={busyInvite} />
                    </label>
                    <label>E-mail
                      <input type="email" name="email" value={form.email} placeholder="nom@exemple.com" autoComplete="off"
                        onChange={(e) => setForm({ ...form, email: e.target.value })} disabled={busyInvite} />
                    </label>
                    <label>Mot de passe
                      <PasswordField
                        name="password"
                        value={form.password}
                        placeholder="Minimum 8 caractères"
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        disabled={busyInvite}
                      />
                    </label>
                    <label>Rôle
                      <select name="role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} disabled={busyInvite}>
                        <option value="EMPLOYEE">Employé</option>
                        <option value="CHEF">Chef de projet</option>
                      </select>
                    </label>
                    {form.role === "EMPLOYEE" && (
                      <label>Poste (optionnel)
                        <input type="text" name="jobTitle" value={form.jobTitle} placeholder="Ex: Développeur React"
                          onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} disabled={busyInvite} />
                      </label>
                    )}
                    {msg && <p className={"ad-flash" + (msg.ok ? " ok" : "")} role="status">{msg.text}</p>}
                    <button type="submit" className="ad-send" disabled={busyInvite}>
                      <ISend /> {busyInvite ? "Création..." : "Créer le compte"}
                    </button>
                  </form>
                </section>
              </div>
            </>
          )}

          {/* ---------------- UTILISATEURS ---------------- */}
          {tab === "users" && (
            <div className="ad-split">
              <section className="ad-tile ad-listtile">
                <div className="ad-listhead">
                  <Pills options={["Tous", "Employés", "Chefs", "Admins", "En congé", "Inactifs"]} value={userFilter} onChange={setUserFilter} />
                  <span className="ad-count">{shownUsers.length} / {users.length}</span>
                </div>
                {userActionMsg && (
                  <p className={"ad-flash" + (userActionMsg.ok ? " ok" : "")} role="status" style={{ marginBottom: 10 }}>
                    {userActionMsg.text}
                  </p>
                )}
                <ul className="ad-rows">
                  {shownUsers.map((u) => {
                    const isSelf = String(u.id) === String(currentUserId);
                    return (
                      <li key={u.id} className={selectedId === u.id ? "sel" : ""}>
                        <button type="button" className="ad-row-main" onClick={() => { setSelectedId(u.id); setUserActionMsg(null); }}>
                          <Avatar name={u.name} index={idx(u.id)} size={38} dot={u.active} />
                          <span className="ad-row-txt">
                            <b>{u.name}</b>
                            <small>{u.email}{u.status === "en congé" ? " · En congé" : ""}</small>
                          </span>
                          <span className={"ad-chip " + (u.role === "CHEF" ? "blue" : u.role === "ADMIN" ? "ok" : "")}>
                            {ROLE_SHORT[u.role] || "Employé"}
                          </span>
                        </button>
                        <button type="button" role="switch" aria-checked={u.active} aria-label={`Compte de ${u.name} actif`}
                          className={"ad-switch" + (u.active ? " on" : "")}
                          disabled={isSelf}
                          onClick={() => toggleActive(u)}><i /></button>
                      </li>
                    );
                  })}
                  {shownUsers.length === 0 && <li className="ad-empty">Aucun utilisateur trouvé.</li>}
                </ul>
              </section>

              <aside className="ad-paper" aria-live="polite">
                {selected ? (
                  <>
                    <span className="ad-paper-tag">{ROLE_LABEL[selected.role] || "Employé"}</span>
                    <h3>{selected.name}</h3>
                    <p className="ad-paper-mail">{selected.email}</p>
                    <dl>
                      <div><dt>Statut</dt><dd>{STATUS_LABEL[selected.status] || (selected.active ? "Actif" : "Inactif")}</dd></div>
                      {selected.jobTitle && <div><dt>Poste</dt><dd>{selected.jobTitle}</dd></div>}
                      {selected.department && <div><dt>Département</dt><dd>{selected.department}</dd></div>}
                      <div><dt>Projets suivis</dt><dd>{selected.role === "CHEF"
                        ? projs.filter((p) => p.chefId === selected.id).length
                        : new Set(tasks.filter((t) => t.assigneeId === selected.id).map((t) => t.projectId)).size}</dd></div>
                      <div><dt>Tâches assignées</dt><dd>{tasks.filter((t) => t.assigneeId === selected.id).length}</dd></div>
                      <div><dt>En retard</dt><dd>{tasks.filter((t) => t.assigneeId === selected.id && taskLate(t)).length}</dd></div>
                    </dl>
                    <div className="ad-paper-actions">
                      <a className="ok" href={`mailto:${selected.email}`}><IMail /> Contacter</a>
                      {String(selected.id) !== String(currentUserId) && (
                        <button type="button" disabled={busyUserAction} onClick={() => toggleActive(selected)}>
                          {selected.active ? "Désactiver" : "Activer"}
                        </button>
                      )}
                    </div>
                    {selected.role !== "ADMIN" && String(selected.id) !== String(currentUserId) && (
                      <div className="ad-paper-actions" style={{ marginTop: 8 }}>
                        <button
                          type="button"
                          disabled={busyUserAction}
                          onClick={() => applyStatus(selected, selected.status === "en congé" ? "active" : "en congé")}
                        >
                          {selected.status === "en congé" ? "Fin de congé" : "En congé"}
                        </button>
                        <button
                          type="button"
                          disabled={busyUserAction}
                          onClick={() => handleDelete(selected)}
                        >
                          Supprimer
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="ad-paper-empty">Sélectionnez un utilisateur pour voir sa fiche.</p>
                )}
              </aside>
            </div>
          )}

          {/* ---------------- PROJETS ---------------- */}
          {tab === "projects" && (
            <section className="ad-tile ad-listtile">
              <div className="ad-listhead">
                <Pills options={["Tous", "Planifié", "En cours", "En retard", "Terminé", "Annulé"]} value={projFilter} onChange={(v) => { setProjFilter(v); setProjectActionMsg(null); }} />
                <span className="ad-count">{shownProjs.length} / {projs.length}</span>
              </div>
              {projectActionMsg && (
                <p className={"ad-flash" + (projectActionMsg.ok ? " ok" : "")} role="status" style={{ marginBottom: 10 }}>
                  {projectActionMsg.text}
                </p>
              )}
              <ul className="ad-rows">
                {shownProjs.map((p) => (
                  <li key={p.id} className="ad-proj">
                    <span className="ad-row-txt"><b>{p.name}</b><small>Chef : {p.chef?.name || "—"} · échéance {p.due || "—"}</small></span>
                    <div className="bar" role="img" aria-label={`${p.pct} pour cent`}><i style={{ width: `${Math.max(p.pct, 2)}%` }} /></div>
                    <b className="pc">{p.pct}%</b>
                    <small className="tk">{p.done}/{p.total} tâches</small>
                    <span className={"ad-chip " + (p.status === "Terminé" ? "ok" : p.status === "En retard" ? "late" : p.status === "En cours" ? "blue" : "")}>{p.status}</span>
                    <button
                      type="button"
                      className="ad-chip away"
                      style={{ border: "none", cursor: busyProjectAction ? "not-allowed" : "pointer" }}
                      disabled={busyProjectAction}
                      aria-label={`Supprimer le projet ${p.name}`}
                      onClick={() => handleDeleteProject(p)}
                    >
                      Supprimer
                    </button>
                  </li>
                ))}
                {shownProjs.length === 0 && <li className="ad-empty">Aucun projet trouvé.</li>}
              </ul>
            </section>
          )}

          {/* ---------------- TÂCHES ---------------- */}
          {tab === "tasks" && (
            <section className="ad-tile ad-listtile">
              <div className="ad-listhead">
                <Pills options={["Toutes", "Non commencée", "En cours", "Terminée", "En retard", "Annulée"]} value={taskFilter} onChange={setTaskFilter} />
                <span className="ad-count">{shownTasks.length} / {tasks.length}</span>
              </div>
              <ul className="ad-rows">
                {shownTasks.map((t) => {
                  const late = taskLate(t);
                  return (
                    <li key={t.id} className={"ad-task" + (late ? " late" : "")}>
                      <span className="ad-row-txt">
                        <b>{t.title}</b>
                        <small>{projs.find((p) => p.id === t.projectId)?.name || "—"} · {userById[t.assigneeId]?.name || "Non assignée"} · {t.priority} · {t.due || "—"}</small>
                      </span>
                      <span className={"ad-chip " + (late ? "late" : t.status === "Terminée" ? "ok" : t.status === "En cours" ? "blue" : "")}>
                        {late ? "En retard" : t.status}
                      </span>
                    </li>
                  );
                })}
                {shownTasks.length === 0 && <li className="ad-empty">Aucune tâche trouvée.</li>}
              </ul>
            </section>
          )}

          {/* ---------------- NOTIFICATIONS (ALERTES RETARD) ---------------- */}
          {tab === "notifs" && (
            <section className="ad-tile ad-listtile">
              <div className="ad-listhead">
                <h2>Alertes &amp; retards</h2>
                <span className="ad-count">{lateProjectAlerts.length + lateTaskAlerts.length} alerte(s)</span>
              </div>
              <ul className="ad-rows">
                {lateProjectAlerts.map((p) => (
                  <li key={`p-${p.id}`} className="ad-task late">
                    <span className="ad-row-txt">
                      <b>Projet en retard : {p.name}</b>
                      <small>Chef : {p.chef?.name || "—"} · échéance {p.due} · {p.done}/{p.total} tâches terminées</small>
                    </span>
                    <span className="ad-chip late">Projet</span>
                  </li>
                ))}
                {lateTaskAlerts.map((t) => (
                  <li key={`t-${t.id}`} className="ad-task late">
                    <span className="ad-row-txt">
                      <b>Tâche en retard : {t.title}</b>
                      <small>{projs.find((p) => p.id === t.projectId)?.name || "—"} · {userById[t.assigneeId]?.name || "Non assignée"} · échéance {t.due}</small>
                    </span>
                    <span className="ad-chip late">{t.priority}</span>
                  </li>
                ))}
                {lateProjectAlerts.length === 0 && lateTaskAlerts.length === 0 && (
                  <li className="ad-empty">Aucun projet ni tâche en retard.</li>
                )}
              </ul>
            </section>
          )}

          {/* ---------------- PARAMÈTRES (PROFIL ADMIN) ---------------- */}
          {tab === "settings" && (
            <section className="ad-tile ad-invite" style={{ maxWidth: 480 }}>
              <h2>Profil administrateur</h2>
              <p className="ad-sub">Modifier vos informations de connexion</p>
              <form onSubmit={submitProfile} noValidate>
                <label>Nom complet
                  <input type="text" value={profForm.full_name}
                    onChange={(e) => setProfDraft((p) => ({ ...p, full_name: e.target.value }))} disabled={busyProf} />
                </label>
                <label>E-mail
                  <input type="email" value={profForm.email}
                    onChange={(e) => setProfDraft((p) => ({ ...p, email: e.target.value }))} disabled={busyProf} />
                </label>
                <label>Nouveau mot de passe (optionnel)
                  <PasswordField
                    value={profForm.password}
                    placeholder="Laisser vide pour ne pas changer"
                    onChange={(e) => setProfDraft((p) => ({ ...p, password: e.target.value }))}
                    disabled={busyProf}
                  />
                </label>
                {profMsg && <p className={"ad-flash" + (profMsg.ok ? " ok" : "")} role="status">{profMsg.text}</p>}
                <button type="submit" className="ad-send" disabled={busyProf}>
                  {busyProf ? "Enregistrement..." : "Enregistrer"}
                </button>
              </form>
            </section>
          )}
        </div>
      </main>

      {/* ============ BARRE D'ONGLETS EN BAS + BOUTON + ============ */}
      <div className="ad-dock">
        <div className="ad-tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id}
              className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>
        <div className="ad-dots" aria-hidden="true">
          {TABS.map((t) => <i key={t.id} className={tab === t.id ? "on" : ""} />)}
        </div>
        <button type="button" className="ad-fab" aria-label="Créer un compte" title="Créer un compte" onClick={quickAdd}><IPlus /></button>
      </div>
    </div>
  );
}
