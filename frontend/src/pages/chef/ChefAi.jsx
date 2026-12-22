import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  useChefData,
  initials,
  statusClass,
} from "../../components/ChefData.jsx";
import { Icon } from "../../components/ChefUi.jsx";
import { tasksApi } from "../../api/chefApi.js";
import { buildChefAiPlan } from "../../utils/aiPlanner.js";
import "./ChefAi.css";

const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const prioClass = (p) =>
  p === "Haute" || p === "Urgente"
    ? "p-haute"
    : p === "Moyenne"
      ? "p-moy"
      : "p-faible";

// ⚠️ Adaptez le nom si votre API de suppression s'appelle autrement.
const deleteTaskApi = (id) => {
  const fn = tasksApi.remove || tasksApi.delete || tasksApi.destroy;
  if (!fn) throw new Error("tasksApi.remove (suppression) est introuvable.");
  return fn(id);
};

/* ---------- Illustration : agent IA ---------- */
function AiAgentArt({ size = 200, uid = "a" }) {
  return (
    <svg
      className="cp-ai-agent"
      width={size}
      height={size * 0.85}
      viewBox="0 0 260 220"
      role="img"
      aria-label="Agent IA qui planifie vos tâches"
    >
      <defs>
        <linearGradient id={`${uid}-head`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a5f4d" />
          <stop offset="1" stopColor="#5a3b30" />
        </linearGradient>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f8a67" />
          <stop offset="1" stopColor="#2f6b4f" />
        </linearGradient>
      </defs>

      <ellipse cx="130" cy="207" rx="50" ry="7" fill="#5a3b30" opacity="0.15" className="ai-shadow" />

      {/* bulle de dialogue */}
      <g className="ai-bob">
        <path d="M66 42 L76 56 L84 42 Z" fill="#fffdf8" stroke="#c9a04a" strokeWidth="1.5" strokeLinejoin="round" />
        <rect x="6" y="8" width="92" height="34" rx="12" fill="#fffdf8" stroke="#c9a04a" strokeWidth="1.5" />
        <rect x="68" y="40" width="14" height="4" fill="#fffdf8" />
        <text x="52" y="29" textAnchor="middle" fontSize="11" fontWeight="700" fill="#5a3b30" fontFamily="Inter, sans-serif">
          Je planifie !
        </text>
      </g>

      {/* carte tâche (droite) */}
      <g className="ai-bob ai-bob2">
        <rect x="188" y="40" width="62" height="42" rx="9" fill="#fffdf8" stroke="#e0d2b8" />
        <circle cx="201" cy="54" r="6" fill="#2f6b4f" />
        <path d="M198 54 l2.5 2.5 l4.5 -5" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="212" y="51" width="30" height="5" rx="2.5" fill="#d9c9a8" />
        <circle cx="201" cy="70" r="6" fill="#c9a04a" />
        <rect x="212" y="67" width="24" height="5" rx="2.5" fill="#d9c9a8" />
      </g>

      {/* carte employé (gauche) */}
      <g className="ai-bob ai-bob3">
        <rect x="8" y="120" width="60" height="40" rx="9" fill="#fffdf8" stroke="#e0d2b8" />
        <circle cx="22" cy="135" r="8" fill="#5a3b30" />
        <text x="22" y="138" textAnchor="middle" fontSize="8" fontWeight="700" fill="#f3e9da" fontFamily="Inter, sans-serif">AJ</text>
        <rect x="35" y="130" width="26" height="5" rx="2.5" fill="#d9c9a8" />
        <rect x="14" y="148" width="46" height="6" rx="3" fill="#e5efe9" />
        <rect x="14" y="148" width="36" height="6" rx="3" fill="#2f6b4f" />
      </g>

      {/* robot */}
      <g className="ai-float">
        <line x1="130" y1="42" x2="130" y2="60" stroke="#5a3b30" strokeWidth="4" strokeLinecap="round" />
        <circle className="ai-pulse" cx="130" cy="36" r="7" fill="#c9a04a" />

        <rect x="77" y="86" width="9" height="24" rx="4.5" fill="#c9a04a" />
        <rect x="174" y="86" width="9" height="24" rx="4.5" fill="#c9a04a" />
        <rect x="85" y="60" width="90" height="70" rx="22" fill={`url(#${uid}-head)`} />
        <rect x="96" y="72" width="68" height="46" rx="15" fill="#2b1d18" />
        <ellipse className="ai-blink" cx="118" cy="92" rx="5.5" ry="6.5" fill="#f1c85a" />
        <ellipse className="ai-blink" cx="142" cy="92" rx="5.5" ry="6.5" fill="#f1c85a" />
        <path d="M117 105 Q130 114 143 105" stroke="#f1c85a" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="106" cy="104" r="3.5" fill="#e07a6a" opacity="0.55" />
        <circle cx="154" cy="104" r="3.5" fill="#e07a6a" opacity="0.55" />

        <rect x="98" y="136" width="64" height="52" rx="17" fill={`url(#${uid}-body)`} />
        <circle cx="130" cy="160" r="12" fill="#fffdf8" opacity="0.95" />
        <path d="M124 160 l4.5 4.5 l8 -9" stroke="#2f6b4f" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />

        <path d="M98 148 Q80 158 84 176" stroke="#5a3b30" strokeWidth="10" fill="none" strokeLinecap="round" />
        <circle cx="84" cy="178" r="7" fill="#c9a04a" />
        <g className="ai-wave">
          <path d="M162 148 Q186 142 192 118" stroke="#5a3b30" strokeWidth="10" fill="none" strokeLinecap="round" />
          <circle cx="192" cy="115" r="7.5" fill="#c9a04a" />
        </g>
      </g>

      <path className="ai-twinkle" d="M232 112 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" fill="#c9a04a" />
      <path className="ai-twinkle ai-twinkle2" d="M26 86 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#c9a04a" />
    </svg>
  );
}

/* ---------- Formulaire d'ajout manuel d'une tâche ---------- */
function AddTaskForm({ employees, employeNom, busy, onSubmit, onCancel }) {
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [priorite, setPriorite] = useState("Moyenne");
  const [dateLimite, setDateLimite] = useState("");
  const [employeId, setEmployeId] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!titre.trim()) return;
    onSubmit({
      titre: titre.trim(),
      description: description.trim(),
      priorite,
      dateLimite: dateLimite || null,
      employeId: employeId === "" ? null : employeId,
    });
  };

  return (
    <form className="cp-ai-form" onSubmit={submit}>
      <h4>Nouvelle tâche pour ce projet</h4>
      <div className="cp-ai-form-grid">
        <label className="wide">
          <span>Titre *</span>
          <input
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            placeholder="Ex. : Rédiger la documentation"
            required
          />
        </label>
        <label className="wide">
          <span>Description</span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Détails de la tâche (facultatif)"
          />
        </label>
        <label>
          <span>Priorité</span>
          <select value={priorite} onChange={(e) => setPriorite(e.target.value)}>
            <option>Haute</option>
            <option>Moyenne</option>
            <option>Faible</option>
          </select>
        </label>
        <label>
          <span>Échéance</span>
          <input
            type="date"
            value={dateLimite}
            onChange={(e) => setDateLimite(e.target.value)}
          />
        </label>
        <label className="wide">
          <span>Affecter à</span>
          <select value={employeId} onChange={(e) => setEmployeId(e.target.value)}>
            <option value="">Non affectée</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {employeNom(emp.id)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="cp-ai-form-actions">
        <button
          type="button"
          className="cp-btn ghost small"
          onClick={onCancel}
          disabled={busy}
        >
          Annuler
        </button>
        <button type="submit" className="cp-btn primary small" disabled={busy}>
          {busy ? "Ajout…" : "Ajouter la tâche"}
        </button>
      </div>
    </form>
  );
}

export default function ChefAi() {
  const {
    projects,
    tasks,
    setTasks,
    employees,
    search,
    employeNom,
    projectStatus,
    loading,
    error,
  } = useChefData();

  const [minTasks, setMinTasks] = useState(4);
  const [countChosen, setCountChosen] = useState(false);
  const [balanceWorkload, setBalanceWorkload] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  // Rien ne s'affiche tant que le projet ET le nombre de tâches ne sont pas choisis
  const ready = selectedProjectId !== "" && countChosen;
  const [planSnapshot, setPlanSnapshot] = useState(null);

  const [selectedEmpByKey, setSelectedEmpByKey] = useState({});
  const [createdByKey, setCreatedByKey] = useState({});
  const [reassignedIds, setReassignedIds] = useState({});
  const [dismissedKeys, setDismissedKeys] = useState({}); // suggestions retirées
  const [deletedIds, setDeletedIds] = useState({}); // tâches supprimées
  const [addedByProject, setAddedByProject] = useState({}); // tâches ajoutées à la main
  const [formProjectId, setFormProjectId] = useState(null);
  const [busyKey, setBusyKey] = useState("");
  const [busyScope, setBusyScope] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const plan = useMemo(() => {
    if (!ready) return null;
    if (planSnapshot) return planSnapshot;
    if (loading || error) return null;
    return buildChefAiPlan({
      projects,
      tasks,
      employees,
      minTasks,
      balanceWorkload,
    });
  }, [
    planSnapshot,
    loading,
    error,
    projects,
    tasks,
    employees,
    minTasks,
    balanceWorkload,
    ready,
  ]);

  const runAnalysis = (nextMin = minTasks, nextBalance = balanceWorkload) => {
    setPlanSnapshot(
      buildChefAiPlan({
        projects,
        tasks,
        employees,
        minTasks: nextMin,
        balanceWorkload: nextBalance,
      }),
    );
    setSelectedEmpByKey({});
    setCreatedByKey({});
    setDismissedKeys({});
    setActionError("");
    setNotice("");
  };

  // Plans visibles : filtre projet + recherche + suggestions retirées
  const visiblePlans = useMemo(() => {
    if (!plan || !ready) return [];
    const needle = search.trim().toLowerCase();
    return plan.projectPlans
      .map((pp) => ({
        ...pp,
        suggestedTasks: pp.suggestedTasks.filter(
          (t) => !dismissedKeys[t.key] || createdByKey[t.key],
        ),
      }))
      .filter(({ project, suggestedTasks }) => {
        if (
          selectedProjectId !== "all" &&
          String(project.id) !== String(selectedProjectId)
        ) {
          return false;
        }
        if (!needle) return true;
        const hay = [
          project.nom,
          project.description,
          ...suggestedTasks.map(
            (t) => `${t.titre} ${t.description} ${t.bestEmployee?.name || ""}`,
          ),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(needle);
      });
  }, [plan, ready, selectedProjectId, search, dismissedKeys, createdByKey]);

  const summary = useMemo(() => {
    let totalSuggested = 0;
    let totalCreated = 0;
    const uniqueBestIds = new Set();

    for (const p of visiblePlans) {
      for (const t of p.suggestedTasks) {
        totalSuggested += 1;
        if (createdByKey[t.key]) totalCreated += 1;
        const chosenId =
          selectedEmpByKey[t.key] ?? t.bestEmployee?.employeeId ?? null;
        if (chosenId != null && chosenId !== "") {
          uniqueBestIds.add(String(chosenId));
        }
      }
    }

    return {
      projectsCount: visiblePlans.length,
      totalSuggested,
      totalCreated,
      uniqueEmployees: uniqueBestIds.size,
    };
  }, [visiblePlans, createdByKey, selectedEmpByKey]);

  const resolveCandidate = (task) => {
    const chosenId = selectedEmpByKey[task.key];
    if (chosenId !== undefined) {
      return (
        task.recommendations.find(
          (r) => String(r.employeeId) === String(chosenId),
        ) || null
      );
    }
    return task.bestEmployee || null;
  };

  /* ---------- Création de tâches IA ---------- */
  const createSuggestedTask = async (task) => {
    if (createdByKey[task.key]) return null;
    if (!planSnapshot && plan) {
      setPlanSnapshot(plan);
    }
    const cand = resolveCandidate(task);
    const saved = await tasksApi.create({
      titre: task.titre,
      description: task.description,
      priorite: task.priorite,
      dateLimite: task.dateLimite,
      projetId: task.projectId,
      employeId: cand ? cand.employeeId : null,
      statut: "Non commencée",
    });
    setTasks((all) => [...all, saved]);
    setCreatedByKey((prev) => ({ ...prev, [task.key]: saved }));
    return saved;
  };

  const handleCreateOne = async (task) => {
    setBusyKey(task.key);
    setActionError("");
    setNotice("");
    try {
      const saved = await createSuggestedTask(task);
      if (saved) {
        const cand = resolveCandidate(task);
        setNotice(
          cand
            ? `Tâche « ${saved.titre} » créée et affectée à ${cand.name}.`
            : `Tâche « ${saved.titre} » créée.`,
        );
      }
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyKey("");
    }
  };

  const handleCreateProjectTasks = async (projectPlan) => {
    const pending = projectPlan.suggestedTasks.filter(
      (t) => !createdByKey[t.key],
    );
    if (pending.length === 0) return;

    setBusyScope(`project-${projectPlan.project.id}`);
    setActionError("");
    setNotice("");
    let createdCount = 0;
    try {
      for (const task of pending) {
        await createSuggestedTask(task);
        createdCount += 1;
      }
      setNotice(
        `${createdCount} tâche(s) créée(s) et affectée(s) pour « ${projectPlan.project.nom} ».`,
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyScope("");
    }
  };

  const handleCreateAll = async () => {
    const pending = visiblePlans.flatMap((p) =>
      p.suggestedTasks.filter((t) => !createdByKey[t.key]),
    );
    if (pending.length === 0) return;

    setBusyScope("all");
    setActionError("");
    setNotice("");
    let createdCount = 0;
    try {
      for (const task of pending) {
        await createSuggestedTask(task);
        createdCount += 1;
      }
      setNotice(
        `${createdCount} tâche(s) IA créée(s) et affectée(s) sur ${visiblePlans.length} projet(s).`,
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyScope("");
    }
  };

  /* ---------- Suppression ---------- */
  // Retirer une suggestion IA (rien n'est supprimé en base)
  const handleDismissSuggestion = (task) => {
    setDismissedKeys((prev) => ({ ...prev, [task.key]: true }));
    setNotice(`Suggestion « ${task.titre} » retirée de la liste.`);
    setActionError("");
  };

  // Supprimer une tâche IA déjà créée : retour à l'état « suggestion »
  const handleDeleteCreated = async (task) => {
    const saved = createdByKey[task.key];
    if (!saved) return;
    if (!window.confirm(`Supprimer la tâche « ${saved.titre} » ?`)) return;
    setBusyKey(task.key);
    setActionError("");
    setNotice("");
    try {
      await deleteTaskApi(saved.id);
      setTasks((all) => all.filter((t) => t.id !== saved.id));
      setCreatedByKey((prev) => {
        const next = { ...prev };
        delete next[task.key];
        return next;
      });
      setNotice(`Tâche « ${saved.titre} » supprimée.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyKey("");
    }
  };

  // Supprimer une tâche déjà existante dans le projet
  const handleDeleteExisting = async (et) => {
    if (!window.confirm(`Supprimer définitivement « ${et.titre} » ?`)) return;
    setBusyKey(`existing-${et.id}`);
    setActionError("");
    setNotice("");
    try {
      await deleteTaskApi(et.id);
      setTasks((all) => all.filter((t) => t.id !== et.id));
      setDeletedIds((prev) => ({ ...prev, [et.id]: true }));
      setNotice(`Tâche « ${et.titre} » supprimée.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyKey("");
    }
  };

  /* ---------- Ajout manuel ---------- */
  const handleAddManual = async (project, values) => {
    setBusyKey(`add-${project.id}`);
    setActionError("");
    setNotice("");
    try {
      const saved = await tasksApi.create({
        ...values,
        projetId: project.id,
        statut: "Non commencée",
      });
      setTasks((all) => [...all, saved]);
      setAddedByProject((prev) => ({
        ...prev,
        [project.id]: [...(prev[project.id] || []), saved],
      }));
      setFormProjectId(null);
      setNotice(`Tâche « ${saved.titre} » ajoutée au projet « ${project.nom} ».`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyKey("");
    }
  };

  /* ---------- Réaffectation ---------- */
  const handleAssignExisting = async (existingTask) => {
    if (!existingTask.bestEmployee) return;
    const targetEmpId = existingTask.bestEmployee.employeeId;
    setBusyKey(`existing-${existingTask.id}`);
    setActionError("");
    setNotice("");
    try {
      const updated = await tasksApi.update(existingTask.id, {
        employeId: targetEmpId,
      });
      setTasks((all) =>
        all.map((t) => (t.id === existingTask.id ? updated : t)),
      );
      setReassignedIds((prev) => ({ ...prev, [existingTask.id]: targetEmpId }));
      setNotice(
        `Tâche existante « ${existingTask.titre} » affectée à ${existingTask.bestEmployee.name}.`,
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyKey("");
    }
  };

  if (loading) return <p className="cp-empty">Chargement de l’analyse IA…</p>;
  if (error) {
    return (
      <p className="cp-notice" role="alert">
        {error}
      </p>
    );
  }

  const totalPendingAll = visiblePlans.reduce(
    (sum, p) =>
      sum + p.suggestedTasks.filter((t) => !createdByKey[t.key]).length,
    0,
  );
  const anyBusy = !!busyScope || !!busyKey;

  return (
    <>
      <section className="cp-hero cp-ai-hero">
        <div className="cp-ai-hero-text">
          <h1>
            Planification <em>IA</em> par projet
          </h1>
          <p className="cp-sub">
            Votre agent IA propose des tâches pour chaque projet et recommande
            l’employé le plus adapté. Vous gardez la main : créez, modifiez
            l’affectation, retirez ou ajoutez vos propres tâches.
          </p>
        </div>
        <AiAgentArt size={190} uid="hero" />
      </section>

      {/* ---------- Paramètres ---------- */}
      <section className="cp-ai-controls" aria-label="Paramètres IA">
        <label className="cp-ai-control-group">
          <span className="cp-ai-step">1</span>
          <span>Projet :</span>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="" disabled>
              — Choisir un projet —
            </option>
            <option value="all">Tous mes projets ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </label>

        <label className="cp-ai-control-group">
          <span className="cp-ai-step">2</span>
          <span>Tâches / projet :</span>
          <select
            value={countChosen ? minTasks : ""}
            onChange={(e) => {
              const next = Math.max(4, Number(e.target.value));
              setMinTasks(next);
              setCountChosen(true);
              runAnalysis(next, balanceWorkload);
            }}
          >
            <option value="" disabled>
              — Nombre de tâches —
            </option>
            <option value={4}>4 tâches (minimum)</option>
            <option value={5}>5 tâches</option>
            <option value={6}>6 tâches</option>
          </select>
        </label>

        <label className="cp-ai-check">
          <input
            type="checkbox"
            checked={balanceWorkload}
            onChange={(e) => {
              const next = e.target.checked;
              setBalanceWorkload(next);
              runAnalysis(minTasks, next);
            }}
          />
          <span>Équilibrer la charge entre employés</span>
        </label>

        <div className="cp-ai-controls-right">
          <button
            type="button"
            className="cp-btn ghost small"
            disabled={anyBusy}
            onClick={() => runAnalysis(minTasks, balanceWorkload)}
          >
            <Icon name="spark" size={14} /> Actualiser l’analyse
          </button>
          <button
            type="button"
            className="cp-btn primary small"
            disabled={totalPendingAll === 0 || anyBusy}
            onClick={handleCreateAll}
          >
            <Icon name="plus" size={14} />{" "}
            {busyScope === "all"
              ? "Création en cours…"
              : `Créer toutes les tâches (${totalPendingAll})`}
          </button>
        </div>
      </section>

      {ready && (
      <section className="cp-stats">
        <div className="cp-stat note1">
          <span>Projets analysés</span>
          <strong>{summary.projectsCount}</strong>
        </div>
        <div className="cp-stat note2">
          <span>Tâches IA proposées</span>
          <strong>{summary.totalSuggested}</strong>
        </div>
        <div className="cp-stat note3">
          <span>Employés mobilisés</span>
          <strong>{summary.uniqueEmployees}</strong>
        </div>
        <div className="cp-stat note4">
          <span>Tâches créées (session)</span>
          <strong>{summary.totalCreated}</strong>
        </div>
      </section>
      )}

      {actionError && (
        <p className="cp-notice" role="alert">
          {actionError}
        </p>
      )}
      {notice && (
        <p
          className="cp-notice"
          style={{
            background: "#E7F4EC",
            borderColor: "rgba(47,107,79,.3)",
            color: "#1F5438",
          }}
          role="status"
        >
          {notice}
        </p>
      )}

      {projects.length === 0 ? (
        <section className="cp-panel">
          <p className="cp-empty">
            Vous n’avez encore aucun projet.{" "}
            <Link to="/chef">Créez un projet</Link> depuis le tableau de bord
            pour obtenir des recommandations IA.
          </p>
        </section>
      ) : !ready ? (
        <section className="cp-ai-empty-state">
          <AiAgentArt size={230} uid="empty" />
          <h2>Votre agent IA est prêt à travailler</h2>
          <p>Pour afficher les tâches proposées, choisissez dans la barre ci-dessus :</p>
          <ol className="cp-ai-empty-steps">
            <li className={selectedProjectId !== "" ? "done" : ""}>
              <span>{selectedProjectId !== "" ? "✓" : "1"}</span> Un projet
            </li>
            <li className={countChosen ? "done" : ""}>
              <span>{countChosen ? "✓" : "2"}</span> Le nombre de tâches à générer
            </li>
          </ol>
        </section>
      ) : visiblePlans.length === 0 ? (
        <p className="cp-empty">
          Aucun projet ne correspond à votre filtre de recherche.
        </p>
      ) : (
        <section className="cp-ai-projects">
          {visiblePlans.map((projectPlan) => {
            const { project, suggestedTasks } = projectPlan;

            // Tâches existantes = plan + ajoutées à la main − supprimées (sans doublon)
            const existingMap = new Map();
            [
              ...projectPlan.existingTasks,
              ...(addedByProject[project.id] || []),
            ].forEach((t) => existingMap.set(t.id, t));
            const existingTasks = [...existingMap.values()].filter(
              (t) => !deletedIds[t.id],
            );

            const pendingCount = suggestedTasks.filter(
              (t) => !createdByKey[t.key],
            ).length;
            const isProjBusy = busyScope === `project-${project.id}`;
            const projStatus = projectStatus(project);

            return (
              <article key={project.id} className="cp-ai-proj">
                {/* ----- En-tête du projet ----- */}
                <header className="cp-ai-proj-head">
                  <div className="cp-ai-proj-info">
                    <div className="cp-ai-proj-title-row">
                      <h2>{project.nom}</h2>
                      <span className={`cp-chip ${statusClass(projStatus)}`}>
                        {projStatus}
                      </span>
                    </div>
                    {project.description && (
                      <p className="cp-muted" style={{ marginTop: 6 }}>
                        {project.description}
                      </p>
                    )}
                    <div className="cp-ai-proj-meta">
                      <span>
                        Période : {fmt(project.debut)} → {fmt(project.fin)}
                      </span>
                    </div>
                    <div className="cp-ai-proj-counters">
                      <span className="cp-ai-counter ai">
                        <b>{suggestedTasks.length}</b> proposée(s) par l’IA
                      </span>
                      <span className="cp-ai-counter ok">
                        <b>{suggestedTasks.length - pendingCount}</b> créée(s)
                      </span>
                      <span className="cp-ai-counter">
                        <b>{existingTasks.length}</b> déjà dans le projet
                      </span>
                    </div>
                  </div>

                  <div className="cp-ai-proj-actions">
                    <button
                      type="button"
                      className="cp-btn ghost small"
                      disabled={anyBusy}
                      onClick={() =>
                        setFormProjectId(
                          formProjectId === project.id ? null : project.id,
                        )
                      }
                    >
                      <Icon name="plus" size={14} />{" "}
                      {formProjectId === project.id
                        ? "Fermer le formulaire"
                        : "Ajouter une tâche"}
                    </button>
                    <button
                      type="button"
                      className="cp-btn primary small"
                      disabled={pendingCount === 0 || anyBusy}
                      onClick={() => handleCreateProjectTasks(projectPlan)}
                    >
                      <Icon name="spark" size={14} />{" "}
                      {isProjBusy
                        ? "Création…"
                        : pendingCount === 0
                          ? "Toutes créées ✓"
                          : `Créer les ${pendingCount} tâches IA`}
                    </button>
                  </div>
                </header>

                {formProjectId === project.id && (
                  <AddTaskForm
                    employees={employees}
                    employeNom={employeNom}
                    busy={busyKey === `add-${project.id}`}
                    onCancel={() => setFormProjectId(null)}
                    onSubmit={(values) => handleAddManual(project, values)}
                  />
                )}

                {/* ----- Section 1 : tâches proposées ----- */}
                <div className="cp-ai-section-title">
                  <h3>
                    <span className="cp-ai-section-badge">1</span> Tâches
                    proposées par l’IA
                  </h3>
                  <p>
                    Suggestions non enregistrées. Choisissez l’employé puis
                    cliquez sur « Créer &amp; affecter », ou retirez la
                    suggestion.
                  </p>
                </div>

                {suggestedTasks.length === 0 ? (
                  <p className="cp-ai-empty-box">
                    Plus aucune suggestion pour ce projet. Cliquez sur «
                    Actualiser l’analyse » pour en regénérer, ou ajoutez votre
                    propre tâche.
                  </p>
                ) : (
                  <div className="cp-ai-task-grid">
                    {suggestedTasks.map((task, idx) => {
                      const cand = resolveCandidate(task);
                      const createdTask = createdByKey[task.key];
                      const isTaskBusy = busyKey === task.key;
                      const chosenId =
                        selectedEmpByKey[task.key] ??
                        (task.bestEmployee
                          ? String(task.bestEmployee.employeeId)
                          : "");

                      return (
                        <div
                          key={task.key}
                          className={`cp-ai-task-card ${createdTask ? "created" : ""}`}
                        >
                          <div className="cp-ai-task-top">
                            <span className="cp-ai-num">#{idx + 1}</span>
                            <span
                              className={`cp-prio ${prioClass(task.priorite)}`}
                            >
                              {task.priorite}
                            </span>
                            <span className="cp-ai-due">
                              Échéance : {fmt(task.dateLimite)}
                            </span>
                            {createdTask ? (
                              <button
                                type="button"
                                className="cp-ai-icon-btn danger"
                                title="Supprimer cette tâche"
                                disabled={isTaskBusy || !!busyScope}
                                onClick={() => handleDeleteCreated(task)}
                              >
                                Supprimer
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="cp-ai-icon-btn"
                                title="Retirer cette suggestion"
                                disabled={isTaskBusy || !!busyScope}
                                onClick={() => handleDismissSuggestion(task)}
                              >
                                Retirer
                              </button>
                            )}
                          </div>

                          <h4 className="cp-ai-task-title">{task.titre}</h4>
                          <p className="cp-ai-task-desc">{task.description}</p>
                          {task.rationale && (
                            <p className="cp-ai-rationale">
                              Pourquoi : {task.rationale}
                            </p>
                          )}

                          <div className="cp-ai-req-block">
                            <span className="cp-ai-mini-label">
                              Compétences requises
                            </span>
                            <div className="cp-ai-req-row">
                              {Object.entries(task.requirements).map(
                                ([skill, lvl]) => (
                                  <span key={skill} className="cp-ai-req-pill">
                                    {skill} · {lvl}/5
                                  </span>
                                ),
                              )}
                            </div>
                          </div>

                          <div className="cp-ai-rec-box">
                            <div className="cp-ai-rec-label">
                              <span>Employé recommandé</span>
                              {cand &&
                                task.bestEmployee &&
                                String(cand.employeeId) ===
                                  String(task.bestEmployee.employeeId) && (
                                  <span>#1 Optimal</span>
                                )}
                            </div>

                            {cand ? (
                              <>
                                <div className="cp-ai-best">
                                  <span className="cp-mini-avatar">
                                    {initials(cand.name)}
                                  </span>
                                  <div className="cp-ai-best-info">
                                    <strong>{cand.name}</strong>
                                    <small>
                                      {cand.poste}
                                      {cand.departement
                                        ? ` · ${cand.departement}`
                                        : ""}
                                    </small>
                                  </div>
                                  <span className="cp-ai-score-pill">
                                    Score {cand.score}%
                                  </span>
                                </div>

                                <div className="cp-ai-metrics">
                                  <span>
                                    Compétences : {cand.skillScore}% (
                                    {cand.matchedSkills}/{cand.totalSkills})
                                  </span>
                                  <span>
                                    Charge : {cand.currentTasks} tâche(s)
                                  </span>
                                  {cand.missing.length === 0 ? (
                                    <span>Tous les requis couverts</span>
                                  ) : (
                                    <span>
                                      Écart : {cand.missing.join(", ")}
                                    </span>
                                  )}
                                </div>
                              </>
                            ) : (
                              <p className="cp-muted" style={{ margin: 0 }}>
                                Aucun employé actif disponible.
                              </p>
                            )}

                            <div className="cp-ai-alt-row">
                              {task.recommendations.length > 0 && (
                                <select
                                  className="cp-ai-alt-select"
                                  aria-label={`Employé pour ${task.titre}`}
                                  value={chosenId}
                                  disabled={!!createdTask}
                                  onChange={(e) =>
                                    setSelectedEmpByKey((prev) => ({
                                      ...prev,
                                      [task.key]: e.target.value,
                                    }))
                                  }
                                >
                                  {task.recommendations.map((rec, rank) => (
                                    <option
                                      key={rec.employeeId}
                                      value={rec.employeeId}
                                    >
                                      #{rank + 1} {rec.name} ({rec.score}% ·{" "}
                                      {rec.currentTasks} en cours)
                                    </option>
                                  ))}
                                </select>
                              )}

                              {createdTask ? (
                                <span className="cp-ai-created-badge">
                                  Créée &amp; affectée ✓
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="cp-btn primary small"
                                  disabled={isTaskBusy || !!busyScope}
                                  onClick={() => handleCreateOne(task)}
                                >
                                  <Icon name="plus" size={13} />{" "}
                                  {isTaskBusy
                                    ? "Création…"
                                    : "Créer & affecter"}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ----- Section 2 : tâches existantes ----- */}
                <div className="cp-ai-section-title">
                  <h3>
                    <span className="cp-ai-section-badge">2</span> Tâches déjà
                    dans le projet ({existingTasks.length})
                  </h3>
                  <p>
                    Tâches enregistrées. L’IA indique le meilleur profil ; vous
                    pouvez réaffecter ou supprimer.
                  </p>
                </div>

                {existingTasks.length === 0 ? (
                  <p className="cp-ai-empty-box">
                    Ce projet n’a pas encore de tâche enregistrée.
                  </p>
                ) : (
                  <div className="cp-ai-existing-list">
                    {existingTasks.map((et) => {
                      const effectiveAssignedId =
                        reassignedIds[et.id] ?? et.employeId;
                      const currentAssignee = employeNom(effectiveAssignedId);
                      const best = et.bestEmployee;
                      const alreadyBest =
                        best &&
                        String(effectiveAssignedId) === String(best.employeeId);
                      const isExBusy = busyKey === `existing-${et.id}`;

                      return (
                        <div key={et.id} className="cp-ai-existing-row">
                          <div className="cp-ai-existing-main">
                            <strong>{et.titre}</strong>
                            <div className="cp-muted" style={{ margin: 0 }}>
                              Statut : {et.statut} · Affectée à :{" "}
                              {currentAssignee || "Non affectée"}
                            </div>
                          </div>

                          <div className="cp-ai-existing-side">
                            {best && (
                              <span className="cp-ai-existing-best">
                                Meilleur profil : <strong>{best.name}</strong>{" "}
                                ({best.score}%)
                              </span>
                            )}
                            {best &&
                              (alreadyBest ? (
                                <span className="cp-chip s-done">Optimal ✓</span>
                              ) : (
                                <button
                                  type="button"
                                  className="cp-btn ghost small"
                                  disabled={isExBusy || !!busyScope}
                                  onClick={() => handleAssignExisting(et)}
                                >
                                  {isExBusy ? "…" : "Affecter"}
                                </button>
                              ))}
                            <button
                              type="button"
                              className="cp-btn danger small"
                              disabled={isExBusy || !!busyScope}
                              onClick={() => handleDeleteExisting(et)}
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}