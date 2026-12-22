import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  useChefData,
  STATUTS,
  PRIORITES,
  ORDRE_PRIO,
  statusClass,
  initials,
} from "../../components/ChefData.jsx";
import { Icon, Field } from "../../components/ChefUi.jsx";
import { tasksApi, recommendApi } from "../../api/chefApi.js";

const EMPTY_TASK = {
  titre: "",
  description: "",
  projetId: "",
  priorite: "Moyenne",
  dateLimite: "",
  employeId: "",
  statut: "Non commencée",
};
const TABS = ["Toutes", ...STATUTS, "En retard"];

const fmt = (d) =>
  new Date(d).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

// Date locale AAAA-MM-JJ (toISOString donnerait la date UTC, parfois décalée d'un jour)
const toLocalISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayISO = () => toLocalISO(new Date());
const tomorrowISO = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toLocalISO(d);
};

const prioClass = (p) =>
  p === "Haute" || p === "Urgente"
    ? "p-haute"
    : p === "Moyenne"
      ? "p-moy"
      : "p-faible";

export default function ChefTaches() {
  const {
    projects,
    tasks,
    setTasks,
    employees,
    search,
    isLate,
    projetNom,
    employeNom,
    stats,
    loading,
    error,
  } = useChefData();
  const [params, setParams] = useSearchParams();

  const [tab, setTab] = useState(
    params.get("tab") === "retard" ? "En retard" : "Toutes",
  );
  const [view, setView] = useState("liste");
  const [fProjet, setFProjet] = useState(params.get("projet") || "Tous");
  const [fEmploye, setFEmploye] = useState(params.get("employe") || "Tous");
  const [fPriorite, setFPriorite] = useState("Tous");
  const [sort, setSort] = useState("dateLimite");

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiReqs, setAiReqs] = useState(null);
  const [aiResults, setAiResults] = useState([]);
  const [aiSummary, setAiSummary] = useState("");

  const resetAi = () => {
    setAiBusy(false);
    setAiError("");
    setAiReqs(null);
    setAiResults([]);
    setAiSummary("");
  };

  const openNew = () => {
    setErrors({});
    resetAi();
    setForm({ ...EMPTY_TASK });
  };

  const openEdit = (t) => {
    setErrors({});
    resetAi();
    setForm({
      ...t,
      projetId: String(t.projetId),
      employeId: t.employeId ? String(t.employeId) : "",
    });
  };

  /* ---------- IA : recommandation d'employés ---------- */
  const fetchRecommendations = async (reqs) => {
    if (!reqs || Object.keys(reqs).length === 0) {
      setAiResults([]);
      setAiSummary("");
      return;
    }
    setAiBusy(true);
    setAiError("");
    try {
      const data = await recommendApi.recommend(reqs);
      setAiResults(data.recommendations || []);
      setAiSummary(data.summary || "");
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiBusy(false);
    }
  };

  const analyzeForTask = async () => {
    const text = [form?.titre, form?.description]
      .filter(Boolean)
      .join(" — ")
      .trim();
    if (!text) {
      setAiError(
        "Saisissez un titre ou une description pour lancer l'analyse IA.",
      );
      return;
    }
    setAiBusy(true);
    setAiError("");
    try {
      const analyzed = await recommendApi.analyze(text);
      const reqs = analyzed.requirements || {};
      setAiReqs(reqs);
      if (Object.keys(reqs).length === 0) {
        setAiResults([]);
        setAiSummary("");
        setAiError("Aucune compétence détectée dans le texte.");
        setAiBusy(false);
        return;
      }
      const data = await recommendApi.recommend(reqs);
      setAiResults(data.recommendations || []);
      setAiSummary(data.summary || "");
    } catch (err) {
      setAiError(err.message);
    } finally {
      setAiBusy(false);
    }
  };

  useEffect(() => {
    if (params.get("nouvelle")) {
      openNew();
      setParams({}, { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const countFor = (name) =>
    name === "Toutes"
      ? tasks.length
      : name === "En retard"
        ? tasks.filter(isLate).length
        : tasks.filter((t) => t.statut === name).length;

  const visible = useMemo(
    () =>
      tasks
        .filter((t) => t.titre.toLowerCase().includes(search.toLowerCase()))
        .filter((t) =>
          tab === "Toutes"
            ? true
            : tab === "En retard"
              ? isLate(t)
              : t.statut === tab,
        )
        .filter((t) => fProjet === "Tous" || t.projetId === Number(fProjet))
        .filter((t) =>
          fEmploye === "Tous"
            ? true
            : fEmploye === "none"
              ? t.employeId === null
              : t.employeId === Number(fEmploye),
        )
        .filter((t) => fPriorite === "Tous" || t.priorite === fPriorite)
        .sort((a, b) =>
          sort === "priorite"
            ? ORDRE_PRIO[a.priorite] - ORDRE_PRIO[b.priorite]
            : a.dateLimite.localeCompare(b.dateLimite),
        ),
    [tasks, search, tab, fProjet, fEmploye, fPriorite, sort], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* ---------- Actions (backend) ---------- */

  // Changement rapide (select / bouton) : on met l'écran à jour d'abord, on annule si le serveur refuse
  const updateTask = async (id, patch) => {
    const before = tasks.find((t) => t.id === id);
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    try {
      const onlyStatus = Object.keys(patch).length === 1 && "statut" in patch;
      if (onlyStatus) {
        await tasksApi.setStatus(id, patch.statut);
      } else {
        const saved = await tasksApi.update(id, patch);
        setTasks((all) => all.map((t) => (t.id === id ? saved : t)));
      }
      setNotice("");
    } catch (err) {
      setTasks((all) => all.map((t) => (t.id === id ? before : t)));
      setNotice(err.message);
    }
  };

  const deleteTask = async (t) => {
    if (!window.confirm(`Supprimer la tâche « ${t.titre} » ?`)) return;
    try {
      await tasksApi.remove(t.id);
      setTasks((all) => all.filter((x) => x.id !== t.id));
      setNotice("");
    } catch (err) {
      setNotice(err.message);
    }
  };

  const moveTask = (t, dir) => {
    const i = STATUTS.indexOf(t.statut) + dir;
    if (i >= 0 && i < STATUTS.length) updateTask(t.id, { statut: STATUTS[i] });
  };

  const saveTask = async (e) => {
    e.preventDefault();
    const f = form;
    const err = {};

    if (!f.titre.trim()) err.titre = "Le titre est obligatoire.";
    if (!f.projetId) err.projetId = "Une tâche doit appartenir à un projet.";

    // Date limite : obligatoire et strictement après aujourd'hui
    if (!f.dateLimite) {
      err.dateLimite = "Date limite obligatoire.";
    } else {
      // En modification, on ne bloque que si la date a été changée
      // (sinon une tâche déjà en retard deviendrait impossible à modifier)
      const original = f.id ? tasks.find((t) => t.id === f.id)?.dateLimite : null;
      if (f.dateLimite !== original && f.dateLimite <= todayISO())
        err.dateLimite = "La date limite doit être après la date d'aujourd'hui.";
    }

    // Date limite comprise dans les dates du projet
    const projet = projects.find((p) => p.id === Number(f.projetId));
    if (
      !err.dateLimite &&
      projet &&
      f.dateLimite &&
      (f.dateLimite < projet.debut || f.dateLimite > projet.fin)
    )
      err.dateLimite = `Doit être entre le ${projet.debut} et le ${projet.fin}.`;

    setErrors(err);
    if (Object.keys(err).length) return;

    const clean = {
      titre: f.titre.trim(),
      description: f.description,
      statut: f.statut,
      priorite: f.priorite,
      dateLimite: f.dateLimite,
      projetId: Number(f.projetId),
      employeId: f.employeId ? Number(f.employeId) : null,
    };

    setSaving(true);
    try {
      const saved = f.id
        ? await tasksApi.update(f.id, clean)
        : await tasksApi.create(clean);
      setTasks((all) =>
        f.id ? all.map((t) => (t.id === f.id ? saved : t)) : [...all, saved],
      );
      setForm(null);
      setNotice("");
    } catch (e2) {
      // Message du serveur (ex. « due_date must be after today ») affiché dans le formulaire
      setErrors({ form: e2.message });
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (loading) return <p className="cp-empty">Chargement des tâches…</p>;
  if (error)
    return (
      <p className="cp-notice" role="alert">
        {error}
      </p>
    );

  /* ---------- Rendu ---------- */
  return (
    <>
      <section className="cp-hero cp-hero-row">
        <div>
          <h1>
            Mes <em>tâches</em>
          </h1>
          <p className="cp-sub">
            {stats.taches} tâches · {stats.enCours} en cours · {stats.enRetard}{" "}
            en retard
          </p>
        </div>
        <button className="cp-btn primary" onClick={openNew}>
          <Icon name="plus" size={16} /> Nouvelle tâche
        </button>
      </section>

      {notice && (
        <p className="cp-notice" role="alert">
          {notice}
        </p>
      )}

      {/* Onglets de statut */}
      <div className="cp-tabs" role="tablist">
        {TABS.map((name) => (
          <button
            key={name}
            role="tab"
            aria-selected={tab === name}
            className={`cp-tab ${tab === name ? "on" : ""} ${name === "En retard" ? "late" : ""}`}
            onClick={() => setTab(name)}
          >
            {name} <span>{countFor(name)}</span>
          </button>
        ))}
      </div>

      {/* Filtres */}
      <section className="cp-panel">
        <div className="cp-filters">
          <select
            aria-label="Filtrer par projet"
            value={fProjet}
            onChange={(e) => setFProjet(e.target.value)}
          >
            <option value="Tous">Tous les projets</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrer par employé"
            value={fEmploye}
            onChange={(e) => setFEmploye(e.target.value)}
          >
            <option value="Tous">Tous les employés</option>
            <option value="none">Non affectées</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nom}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrer par priorité"
            value={fPriorite}
            onChange={(e) => setFPriorite(e.target.value)}
          >
            {["Tous", ...PRIORITES].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Trier les tâches"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="dateLimite">Trier : date limite</option>
            <option value="priorite">Trier : priorité</option>
          </select>
          <div className="cp-toggle" role="group" aria-label="Mode d'affichage">
            <button
              className={view === "liste" ? "on" : ""}
              onClick={() => setView("liste")}
              aria-label="Vue liste"
            >
              <Icon name="list" size={16} />
            </button>
            <button
              className={view === "tableau" ? "on" : ""}
              onClick={() => setView("tableau")}
              aria-label="Vue tableau"
            >
              <Icon name="board" size={16} />
            </button>
          </div>
        </div>

        {visible.length === 0 && (
          <p className="cp-empty">
            Aucune tâche ne correspond à votre recherche.
          </p>
        )}

        {/* ---------- Vue liste ---------- */}
        {view === "liste" &&
          visible.map((t) => (
            <div key={t.id} className={`cp-row tk ${isLate(t) ? "late" : ""}`}>
              <div className="cp-row-text">
                <h3>{t.titre}</h3>
                <p className="cp-muted">
                  {projetNom(t.projetId)} · limite {fmt(t.dateLimite)}
                  {isLate(t) && <b className="cp-late"> · EN RETARD</b>}
                </p>
              </div>
              <select
                aria-label={`Employé de la tâche ${t.titre}`}
                value={t.employeId ?? ""}
                onChange={(e) =>
                  updateTask(t.id, {
                    employeId: e.target.value ? Number(e.target.value) : null,
                  })
                }
              >
                <option value="">Non affectée</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom}
                  </option>
                ))}
              </select>
              <select
                aria-label={`Priorité de la tâche ${t.titre}`}
                value={t.priorite}
                onChange={(e) => updateTask(t.id, { priorite: e.target.value })}
              >
                {PRIORITES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <select
                className={`cp-status ${statusClass(t.statut)}`}
                aria-label={`Statut de la tâche ${t.titre}`}
                value={t.statut}
                onChange={(e) => updateTask(t.id, { statut: e.target.value })}
              >
                {STATUTS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button
                className="cp-icon-btn"
                aria-label={`Modifier la tâche ${t.titre}`}
                onClick={() => openEdit(t)}
              >
                <Icon name="edit" size={15} />
              </button>
              <button
                className="cp-icon-btn"
                aria-label={`Supprimer la tâche ${t.titre}`}
                onClick={() => deleteTask(t)}
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          ))}

        {/* ---------- Vue tableau (kanban) ---------- */}
        {view === "tableau" && (
          <div className="cp-board">
            {STATUTS.map((col) => {
              const items = visible.filter((t) => t.statut === col);
              return (
                <div key={col} className="cp-col">
                  <h3 className="cp-col-title">
                    <span className={`cp-dot ${statusClass(col)}`} /> {col}{" "}
                    <em>{items.length}</em>
                  </h3>
                  {items.length === 0 && (
                    <p className="cp-empty small">Rien ici</p>
                  )}
                  {items.map((t, i) => (
                    <article
                      key={t.id}
                      className={`cp-card ${isLate(t) ? "late" : ""}`}
                      style={{ "--tilt": `${i % 2 ? 0.5 : -0.5}deg` }}
                    >
                      <div className="cp-card-top">
                        <span className={`cp-prio ${prioClass(t.priorite)}`}>
                          {t.priorite}
                        </span>
                        <span className="cp-muted">{fmt(t.dateLimite)}</span>
                      </div>
                      <h4>{t.titre}</h4>
                      <p className="cp-muted">{projetNom(t.projetId)}</p>
                      {isLate(t) && <b className="cp-late small">EN RETARD</b>}
                      <div className="cp-card-foot">
                        {t.employeId ? (
                          <span
                            className="cp-mini-avatar"
                            title={employeNom(t.employeId)}
                          >
                            {initials(employeNom(t.employeId))}
                          </span>
                        ) : (
                          <span className="cp-muted">Non affectée</span>
                        )}
                        <div className="cp-card-actions">
                          <button
                            className="cp-icon-btn sm"
                            aria-label="Reculer"
                            disabled={t.statut === STATUTS[0]}
                            onClick={() => moveTask(t, -1)}
                          >
                            <Icon name="left" size={14} />
                          </button>
                          <button
                            className="cp-icon-btn sm"
                            aria-label="Avancer"
                            disabled={t.statut === STATUTS[2]}
                            onClick={() => moveTask(t, 1)}
                          >
                            <Icon name="right" size={14} />
                          </button>
                          <button
                            className="cp-icon-btn sm"
                            aria-label="Modifier"
                            onClick={() => openEdit(t)}
                          >
                            <Icon name="edit" size={13} />
                          </button>
                          <button
                            className="cp-icon-btn sm"
                            aria-label="Supprimer"
                            onClick={() => deleteTask(t)}
                          >
                            <Icon name="trash" size={13} />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------- Fenêtre création / modification ---------- */}
      {form && (
        <div
          className="cp-modal"
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? "Modifier la tâche" : "Nouvelle tâche"}
          onMouseDown={(e) => e.target === e.currentTarget && setForm(null)}
        >
          <form
            className="cp-panel cp-form cp-modal-card"
            onSubmit={saveTask}
            noValidate
          >
            <h2>{form.id ? "Modifier la tâche" : "Nouvelle tâche"}</h2>
            <button
              type="button"
              className="cp-modal-x"
              aria-label="Fermer"
              onClick={() => setForm(null)}
            >
              <Icon name="x" size={18} />
            </button>

            <Field label="Titre" error={errors.titre}>
              <input
                autoFocus
                value={form.titre}
                onChange={set("titre")}
                aria-invalid={!!errors.titre}
              />
            </Field>
            <Field label="Description">
              <input value={form.description} onChange={set("description")} />
            </Field>
            <Field label="Projet" error={errors.projetId}>
              <select
                value={form.projetId}
                onChange={set("projetId")}
                aria-invalid={!!errors.projetId}
              >
                <option value="">Choisir un projet</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nom}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Priorité">
              <select value={form.priorite} onChange={set("priorite")}>
                {PRIORITES.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
            <Field label="Date limite (après aujourd'hui)" error={errors.dateLimite}>
              <input
                type="date"
                value={form.dateLimite}
                min={form.id ? undefined : tomorrowISO()}
                onChange={set("dateLimite")}
                aria-invalid={!!errors.dateLimite}
              />
            </Field>

            <Field label="Affecter à (facultatif)">
              <div className="cp-ai-bar">
                <button
                  type="button"
                  className="cp-btn ghost small"
                  disabled={aiBusy}
                  onClick={analyzeForTask}
                >
                  {aiBusy ? "Analyse IA…" : "Suggérer par IA (optionnel)"}
                </button>
                {aiReqs && Object.keys(aiReqs).length > 0 && (
                  <button
                    type="button"
                    className="cp-btn ghost small"
                    disabled={aiBusy}
                    onClick={() => fetchRecommendations(aiReqs)}
                  >
                    Recalculer
                  </button>
                )}
              </div>
              {aiError && (
                <p className="cp-ai-note" role="status">
                  {aiError}
                </p>
              )}
              {aiReqs && Object.keys(aiReqs).length > 0 && (
                <div className="cp-ai-box">
                  <small className="cp-ai-title">
                    Compétences détectées (niveau 1–5) :
                  </small>
                  <div className="cp-ai-chips">
                    {Object.entries(aiReqs).map(([skill, lvl]) => (
                      <span key={skill} className="cp-ai-chip">
                        <span>{skill}</span>
                        <select
                          aria-label={`Niveau ${skill}`}
                          value={lvl}
                          onChange={(e) => {
                            const next = {
                              ...aiReqs,
                              [skill]: Number(e.target.value),
                            };
                            setAiReqs(next);
                          }}
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          aria-label={`Retirer ${skill}`}
                          onClick={() => {
                            const next = { ...aiReqs };
                            delete next[skill];
                            setAiReqs(next);
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  {aiResults.length > 0 && (
                    <div className="cp-ai-list">
                      {aiResults.map((cand) => (
                        <div key={cand.employee_id} className="cp-ai-item">
                          <div>
                            <strong>{cand.name}</strong> · {cand.profile} —
                            Score: <b>{cand.score}</b> ({cand.current_tasks}{" "}
                            tâche(s) en cours)
                          </div>
                          <button
                            type="button"
                            className="cp-btn primary small"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                employeId: String(cand.employee_id),
                              }))
                            }
                          >
                            Choisir
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {aiSummary && (
                    <small className="cp-ai-summary">{aiSummary}</small>
                  )}
                </div>
              )}
              <select value={form.employeId} onChange={set("employeId")}>
                <option value="">Non affectée</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom}
                  </option>
                ))}
              </select>
            </Field>

            {form.id && (
              <Field label="Statut">
                <select value={form.statut} onChange={set("statut")}>
                  {STATUTS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            )}

            {errors.form && (
              <p className="cp-error" role="alert">
                {errors.form}
              </p>
            )}

            <div className="cp-form-actions">
              <button
                type="submit"
                className="cp-btn primary"
                disabled={saving}
              >
                {saving
                  ? "Enregistrement…"
                  : form.id
                    ? "Enregistrer"
                    : "Créer la tâche"}
              </button>
              <button
                type="button"
                className="cp-btn ghost"
                onClick={() => setForm(null)}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}