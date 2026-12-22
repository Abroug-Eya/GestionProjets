import { useState } from "react";
import { Link } from "react-router-dom";
import { getUser } from "../../utils/session.js";
import { useChefData, statusClass } from "../../components/ChefData.jsx";
import { Icon, Field } from "../../components/ChefUi.jsx";
import { projectsApi } from "../../api/chefApi.js";

const EMPTY_PROJECT = { nom: "", description: "", debut: "", fin: "", statut: "Planifié" };
const PROJECT_STATUSES = ["Planifié", "En cours", "Terminé", "Annulé"];

export default function ChefDashboard() {
  const user = getUser();
  const {
    projects,
    setProjects,
    tasks,
    search,
    isLate,
    projetNom,
    projectStatus,
    stats,
    loading,
    error,
  } = useChefData();

  const [projectForm, setProjectForm] = useState(null);
  const [projectErrors, setProjectErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const firstName = (user?.nom || "").split(" ")[0];
  const setP = (k) => (e) =>
    setProjectForm((f) => ({ ...f, [k]: e.target.value }));

  const saveProject = async (e) => {
    e.preventDefault();
    const f = projectForm;
    const err = {};
    if (!f.nom.trim()) err.nom = "Le nom est obligatoire.";
    else if (
      projects.some(
        (p) =>
          p.id !== f.id &&
          p.nom.trim().toLowerCase() === f.nom.trim().toLowerCase(),
      )
    )
      err.nom = "Ce nom de projet existe déjà.";
    if (!f.debut) err.debut = "Date de début obligatoire.";
    if (!f.fin) err.fin = "Date de fin obligatoire.";
    if (f.debut && f.fin && f.fin < f.debut)
      err.fin = "La fin doit être après le début.";
    if (
      !err.debut &&
      !err.fin &&
      f.id &&
      tasks.some(
        (t) =>
          t.projetId === f.id &&
          (t.dateLimite < f.debut || t.dateLimite > f.fin),
      )
    )
      err.fin = "Des tâches ont une date limite hors de ces dates.";
    setProjectErrors(err);
    if (Object.keys(err).length) return;

    const clean = {
      nom: f.nom.trim(),
      description: f.description,
      debut: f.debut,
      fin: f.fin,
      ...(f.statut ? { statut: f.statut } : {}),
    };

    setSaving(true);
    try {
      const saved = f.id
        ? await projectsApi.update(f.id, clean)
        : await projectsApi.create(clean);
      setProjects((all) =>
        f.id ? all.map((p) => (p.id === f.id ? saved : p)) : [...all, saved],
      );
      setProjectForm(null);
      setNotice("");
    } catch (e2) {
      setProjectErrors({ form: e2.message });
    } finally {
      setSaving(false);
    }
  };

  const deleteProject = async (p) => {
    if (tasks.some((t) => t.projetId === p.id)) {
      setNotice(
        `Impossible de supprimer « ${p.nom} » : il possède encore des tâches.`,
      );
      return;
    }
    try {
      await projectsApi.remove(p.id);
      setProjects((all) => all.filter((x) => x.id !== p.id));
      setNotice("");
    } catch (err) {
      setNotice(err.message);
    }
  };

  const needle = search.trim().toLowerCase();
  const visibleProjects = needle
    ? projects.filter((p) =>
        `${p.nom} ${p.description}`.toLowerCase().includes(needle),
      )
    : projects;

  const aSurveiller = tasks
    .filter((t) => t.statut !== "Terminée")
    .filter((t) => !needle || t.titre.toLowerCase().includes(needle))
    .sort((a, b) => a.dateLimite.localeCompare(b.dateLimite))
    .slice(0, 5);

  if (loading) return <p className="cp-empty">Chargement…</p>;
  if (error)
    return (
      <p className="cp-notice" role="alert">
        {error}
      </p>
    );

  return (
    <>
      <section className="cp-hero">
        <h1>
          Bonjour, <em>{firstName}</em>
        </h1>
        <p className="cp-sub">
          Créez vos projets, affectez les tâches et suivez l’avancement de
          l’équipe.
        </p>
        <div
          style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}
        >
          <button
            className="cp-btn primary"
            onClick={() => {
              setProjectErrors({});
              setProjectForm({ ...EMPTY_PROJECT });
            }}
          >
            <Icon name="plus" size={16} /> Nouveau projet
          </button>
          <Link className="cp-btn ghost" to="/chef/taches?nouvelle=1">
            <Icon name="plus" size={16} /> Nouvelle tâche
          </Link>
        </div>
      </section>

      <section className="cp-stats" aria-label="Statistiques">
        <div className="cp-stat note1">
          <span>En cours</span>
          <strong>{stats.enCours}</strong>
        </div>
        <div className="cp-stat note2">
          <span>Terminées</span>
          <strong>{stats.terminees}</strong>
        </div>
        <div className="cp-stat note3">
          <span>En retard</span>
          <strong>{stats.enRetard}</strong>
        </div>
        <div className="cp-stat note4">
          <span>Non commencées</span>
          <strong>{stats.nonCommencees}</strong>
        </div>
        <div className="cp-stat">
          <span>Projets</span>
          <strong>{stats.projets}</strong>
        </div>
        <div className="cp-stat">
          <span>Tâches</span>
          <strong>{stats.taches}</strong>
        </div>
        <div className="cp-stat">
          <span>Projets terminés</span>
          <strong>{stats.projetsTermines}</strong>
        </div>
      </section>

      {notice && (
        <p className="cp-notice" role="alert">
          {notice}
        </p>
      )}

      {projectForm && (
        <form className="cp-panel cp-form" onSubmit={saveProject} noValidate>
          <h2>{projectForm.id ? "Modifier le projet" : "Nouveau projet"}</h2>
          <Field label="Nom (unique)" error={projectErrors.nom}>
            <input
              value={projectForm.nom}
              onChange={setP("nom")}
              aria-invalid={!!projectErrors.nom}
            />
          </Field>
          <Field label="Description">
            <input
              value={projectForm.description}
              onChange={setP("description")}
            />
          </Field>
          <Field label="Date de début" error={projectErrors.debut}>
            <input
              type="date"
              value={projectForm.debut}
              onChange={setP("debut")}
              aria-invalid={!!projectErrors.debut}
            />
          </Field>
          <Field label="Date de fin" error={projectErrors.fin}>
            <input
              type="date"
              value={projectForm.fin}
              onChange={setP("fin")}
              aria-invalid={!!projectErrors.fin}
            />
          </Field>
          {projectForm.id && (
            <Field label="Statut du projet">
              <select
                value={projectForm.statut || "Planifié"}
                onChange={setP("statut")}
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
          )}
          {projectErrors.form && (
            <p className="cp-error" role="alert">
              {projectErrors.form}
            </p>
          )}
          <div className="cp-form-actions">
            <button type="submit" className="cp-btn primary" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button
              type="button"
              className="cp-btn ghost"
              onClick={() => setProjectForm(null)}
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      <h2 className="cp-title">Mes projets</h2>
      <section className="cp-projects">
        {visibleProjects.length === 0 && (
          <p className="cp-empty">
            {projects.length === 0
              ? "Aucun projet pour l’instant."
              : "Aucun projet ne correspond à la recherche."}
          </p>
        )}
        {visibleProjects.map((p) => {
          const list = tasks.filter((t) => t.projetId === p.id);
          const done = list.filter((t) => t.statut === "Terminée").length;
          const percent = list.length
            ? Math.round((done / list.length) * 100)
            : 0;
          const statut = projectStatus(p);
          return (
            <article key={p.id} className="cp-project">
              <div className="cp-project-head">
                <h3>{p.nom}</h3>
                <span className={`cp-chip ${statusClass(statut)}`}>
                  {statut}
                </span>
              </div>
              <p className="cp-muted">{p.description}</p>
              <p className="cp-muted">
                {p.debut} → {p.fin}
              </p>
              <div
                className="cp-progress"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Avancement du projet ${p.nom}`}
              >
                <i style={{ width: `${percent}%` }} />
              </div>
              <p className="cp-muted">
                {done}/{list.length} tâches terminées · {percent}%
              </p>
              <div className="cp-actions">
                <Link
                  className="cp-btn ghost small"
                  to={`/chef/taches?projet=${p.id}`}
                >
                  Tâches ({list.length}) →
                </Link>
                <button
                  className="cp-btn ghost small"
                  onClick={() => {
                    setProjectErrors({});
                    setProjectForm({ ...p });
                  }}
                >
                  <Icon name="edit" size={14} /> Modifier
                </button>
                <button
                  className="cp-btn ghost small danger"
                  onClick={() => deleteProject(p)}
                >
                  <Icon name="trash" size={14} /> Supprimer
                </button>
              </div>
            </article>
          );
        })}
      </section>

      <h2 className="cp-title">À surveiller</h2>
      <section className="cp-panel">
        {aSurveiller.length === 0 && (
          <p className="cp-empty">Tout est terminé 🎉</p>
        )}
        {aSurveiller.map((t) => (
          <div
            key={t.id}
            className={`cp-row ${isLate(t) ? "late" : ""}`}
            style={{ gridTemplateColumns: "minmax(0,1fr) auto" }}
          >
            <div>
              <h3>{t.titre}</h3>
              <p className="cp-muted">
                {projetNom(t.projetId)} · limite {t.dateLimite}
                {isLate(t) && <b className="cp-late"> · EN RETARD</b>}
              </p>
            </div>
            <span className={`cp-chip ${statusClass(t.statut)}`}>
              {t.statut}
            </span>
          </div>
        ))}
        <Link
          className="cp-btn ghost small"
          to="/chef/taches"
          style={{ marginTop: 6 }}
        >
          Voir toutes les tâches →
        </Link>
      </section>
    </>
  );
}
