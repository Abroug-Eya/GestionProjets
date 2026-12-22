import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { employeesApi, projectsApi, tasksApi } from "../api/chefApi.js";

export const STATUTS = ["Non commencée", "En cours", "Terminée"];
export const PRIORITES = ["Faible", "Moyenne", "Haute", "Urgente"];
export const ORDRE_PRIO = { Urgente: 0, Haute: 1, Moyenne: 2, Faible: 3 };

export const statusClass = (s) =>
  s === "Terminée" || s === "Terminé"
    ? "s-done"
    : s === "En cours"
      ? "s-doing"
      : "s-todo";

export const initials = (nom = "") =>
  nom
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const Ctx = createContext(null);
export const useChefData = () => useContext(Ctx);

export function ChefDataProvider({ children }) {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Loads everything from the backend (called once, and available for a manual refresh)
  const reload = useCallback(async () => {
    try {
      const [p, t, e] = await Promise.all([
        projectsApi.list(),
        tasksApi.list(),
        employeesApi.list(),
      ]);
      setProjects(p);
      // The UI has no "cancelled" column: those tasks are left out of the views
      setTasks(t.filter((x) => x.statut !== "Annulée"));
      setEmployees(e);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const isLate = (t) => t.statut !== "Terminée" && t.dateLimite < today;
    const projetNom = (id) => projects.find((p) => p.id === id)?.nom ?? "—";
    const employeNom = (id) => employees.find((e) => e.id === id)?.nom ?? null;
    const projectStatus = (p) => {
      const list = tasks.filter((t) => t.projetId === p.id);
      if (list.length > 0 && list.every((t) => t.statut === "Terminée"))
        return "Terminé";
      if (list.some((t) => t.statut === "En cours" || t.statut === "Terminée"))
        return "En cours";
      return "Non commencé";
    };
    const stats = {
      projets: projects.length,
      taches: tasks.length,
      terminees: tasks.filter((t) => t.statut === "Terminée").length,
      enCours: tasks.filter((t) => t.statut === "En cours").length,
      nonCommencees: tasks.filter((t) => t.statut === "Non commencée").length,
      enRetard: tasks.filter(isLate).length,
      projetsTermines: projects.filter((p) => projectStatus(p) === "Terminé")
        .length,
    };
    return {
      projects,
      setProjects,
      tasks,
      setTasks,
      employees,
      search,
      setSearch,
      loading,
      error,
      reload,
      today,
      isLate,
      projetNom,
      employeNom,
      projectStatus,
      stats,
    };
  }, [projects, tasks, employees, search, loading, error, reload]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
