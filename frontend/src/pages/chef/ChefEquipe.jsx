import { Link } from "react-router-dom";
import { useChefData, initials } from "../../components/ChefData.jsx";
import { Icon } from "../../components/ChefUi.jsx";

export default function ChefEquipe() {
  const { employees, tasks, search, isLate, loading, error } = useChefData();

  const needle = search.trim().toLowerCase();
  const visible = needle
    ? employees.filter((e) =>
        `${e.nom} ${e.poste} ${e.departement} ${e.email}`
          .toLowerCase()
          .includes(needle),
      )
    : employees;

  if (loading) return <p className="cp-empty">Chargement…</p>;
  if (error) return <p className="cp-notice" role="alert">{error}</p>;

  return (
    <>
      <section className="cp-hero">
        <h1>
          Mon <em>équipe</em>
        </h1>
        <p className="cp-sub">
          Consultez les compétences, la charge actuelle et les tâches affectées à chaque collaborateur.
        </p>
      </section>

      <section className="cp-team-grid">
        {visible.length === 0 && (
          <p className="cp-empty">Aucun membre trouvé.</p>
        )}
        {visible.map((e) => {
          const empTasks = tasks.filter((t) => t.employeId === e.id);
          const openCount = empTasks.filter((t) => t.statut !== "Terminée").length;
          const doneCount = empTasks.filter((t) => t.statut === "Terminée").length;
          const lateCount = empTasks.filter(isLate).length;

          return (
            <article key={e.id} className="cp-team-card">
              <div className="cp-team-head">
                <span className="cp-team-av">{initials(e.nom)}</span>
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: 17 }}>{e.nom}</h3>
                  <p className="cp-muted" style={{ margin: 0 }}>
                    {e.poste || "Collaborateur"}
                    {e.departement ? ` · ${e.departement}` : ""}
                  </p>
                </div>
              </div>

              <div className="cp-muted" style={{ fontSize: 12 }}>
                {e.email}
                {e.telephone ? ` · ${e.telephone}` : ""}
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <span className="cp-chip s-doing">{openCount} en cours</span>
                <span className="cp-chip s-done">{doneCount} terminée(s)</span>
                {lateCount > 0 && (
                  <span className="cp-chip" style={{ background: "#FAD9D4", color: "#7C241B" }}>
                    {lateCount} en retard
                  </span>
                )}
              </div>

              {e.skills?.length > 0 && (
                <div className="cp-skill-row">
                  {e.skills.map((s) => (
                    <span key={s.name} className="cp-skill-tag">
                      {s.name} · {s.level}/5
                    </span>
                  ))}
                </div>
              )}

              <div style={{ marginTop: "auto", paddingTop: 6 }}>
                <Link
                  className="cp-btn ghost small"
                  to={`/chef/taches?employe=${e.id}`}
                >
                  <Icon name="tasks" size={14} /> Voir ses tâches ({empTasks.length})
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}
