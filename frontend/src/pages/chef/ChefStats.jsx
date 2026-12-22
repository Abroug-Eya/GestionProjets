import { useChefData, STATUTS, PRIORITES } from "../../components/ChefData.jsx";

export default function ChefStats() {
  const { projects, tasks, employees, stats, loading, error } = useChefData();

  if (loading) return <p className="cp-empty">Chargement…</p>;
  if (error) return <p className="cp-notice" role="alert">{error}</p>;

  const completionPct = stats.taches
    ? Math.round((stats.terminees / stats.taches) * 100)
    : 0;

  const byStatus = STATUTS.map((s) => ({
    label: s,
    count: tasks.filter((t) => t.statut === s).length,
  }));

  const byPriority = PRIORITES.map((p) => ({
    label: p,
    count: tasks.filter((t) => t.priorite === p).length,
  }));

  const workload = employees
    .map((e) => {
      const assigned = tasks.filter((t) => t.employeId === e.id);
      const open = assigned.filter((t) => t.statut !== "Terminée").length;
      return { id: e.id, nom: e.nom, open, total: assigned.length };
    })
    .sort((a, b) => b.open - a.open || b.total - a.total);

  const maxWork = Math.max(1, ...workload.map((w) => w.total));

  return (
    <>
      <section className="cp-hero">
        <h1>
          Statistiques &amp; <em>charge</em>
        </h1>
        <p className="cp-sub">
          Vue d’ensemble de l’avancement des projets, des priorités et de la répartition par membre.
        </p>
      </section>

      <section className="cp-stats">
        <div className="cp-stat note2">
          <span>Taux d’achèvement</span>
          <strong>{completionPct}%</strong>
        </div>
        <div className="cp-stat note1">
          <span>En cours</span>
          <strong>{stats.enCours}</strong>
        </div>
        <div className="cp-stat note3">
          <span>En retard</span>
          <strong>{stats.enRetard}</strong>
        </div>
        <div className="cp-stat note4">
          <span>Projets actifs</span>
          <strong>{projects.length - stats.projetsTermines}</strong>
        </div>
      </section>

      <section className="cp-panel">
        <h2 style={{ marginBottom: 14 }}>Répartition par statut</h2>
        {byStatus.map((row) => {
          const pct = stats.taches ? Math.round((row.count / stats.taches) * 100) : 0;
          return (
            <div key={row.label} className="cp-bar-row">
              <strong>{row.label}</strong>
              <div className="cp-bar-track">
                <i style={{ width: `${pct}%` }} />
              </div>
              <span>{row.count}</span>
            </div>
          );
        })}
      </section>

      <section className="cp-panel">
        <h2 style={{ marginBottom: 14 }}>Répartition par priorité</h2>
        {byPriority.map((row) => {
          const pct = stats.taches ? Math.round((row.count / stats.taches) * 100) : 0;
          return (
            <div key={row.label} className="cp-bar-row">
              <strong>{row.label}</strong>
              <div className="cp-bar-track">
                <i style={{ width: `${pct}%` }} />
              </div>
              <span>{row.count}</span>
            </div>
          );
        })}
      </section>

      <section className="cp-panel">
        <h2 style={{ marginBottom: 14 }}>Charge par membre (tâches ouvertes / totales)</h2>
        {workload.length === 0 ? (
          <p className="cp-empty">Aucun employé enregistré.</p>
        ) : (
          workload.map((w) => (
            <div key={w.id} className="cp-bar-row">
              <strong>{w.nom}</strong>
              <div className="cp-bar-track">
                <i style={{ width: `${Math.round((w.total / maxWork) * 100)}%` }} />
              </div>
              <span>
                {w.open} / {w.total}
              </span>
            </div>
          ))
        )}
      </section>
    </>
  );
}
