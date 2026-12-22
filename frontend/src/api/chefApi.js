// src/api/chefApi.js
// Talks to the real backend and converts between the backend shape (English,
// snake_case, ENUMs) and the shape the chef pages already use (French, camelCase).
import { api } from "./client.js";

/* ---------- Value maps (backend enum <-> UI label) ---------- */
const TASK_STATUS = {
  pending: "Non commencée",
  in_progress: "En cours",
  completed: "Terminée",
  cancelled: "Annulée", // not in STATUTS yet: add it or filter it out
};
const PRIORITY = {
  low: "Faible",
  medium: "Moyenne",
  high: "Haute",
  urgent: "Urgente", // add to PRIORITES / ORDRE_PRIO / prioClass
};
const PROJECT_STATUS = {
  planned: "Planifié",
  in_progress: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
};

const invert = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
const TASK_STATUS_INV = invert(TASK_STATUS);
const PRIORITY_INV = invert(PRIORITY);
const PROJECT_STATUS_INV = invert(PROJECT_STATUS);

// Postgres BIGINT comes back as a string: the pages compare with Number(...)
const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));

/* ---------- Mappers ---------- */
export const taskFromApi = (t) => ({
  id: num(t.id),
  titre: t.title,
  description: t.description ?? "",
  statut: TASK_STATUS[t.status] ?? t.status,
  priorite: PRIORITY[t.priority] ?? t.priority,
  dateLimite: t.due_date,
  projetId: num(t.project_id),
  employeId: num(t.assigned_employee_id),
});

// Accepts a full form or a partial patch (only the keys present are sent)
export const taskToApi = (f) => {
  const out = {};
  if ("titre" in f) out.title = f.titre;
  if ("description" in f) out.description = f.description;
  if ("statut" in f) out.status = TASK_STATUS_INV[f.statut] ?? f.statut;
  if ("priorite" in f) out.priority = PRIORITY_INV[f.priorite] ?? f.priorite;
  if ("dateLimite" in f) out.due_date = f.dateLimite;
  if ("projetId" in f) out.project_id = f.projetId;
  if ("employeId" in f) out.assigned_employee_id = f.employeId ?? null;
  return out;
};

export const projectFromApi = (p) => ({
  id: num(p.id),
  nom: p.name,
  description: p.description ?? "",
  debut: p.start_date,
  fin: p.end_date,
  statut: PROJECT_STATUS[p.status] ?? p.status,
});

export const projectToApi = (f) => {
  const out = {};
  if ("nom" in f) out.name = f.nom;
  if ("description" in f) out.description = f.description;
  if ("debut" in f) out.start_date = f.debut;
  if ("fin" in f) out.end_date = f.fin;
  if ("statut" in f) out.status = PROJECT_STATUS_INV[f.statut] ?? f.statut;
  return out;
};

// IMPORTANT: tasks reference Employee.id, NOT User.id
export const employeeFromUser = (u) => ({
  id: num(u.employee.id),
  userId: num(u.id),
  nom: u.full_name,
  email: u.email,
  status: u.status,
  poste: u.employee.job_title ?? "",
  departement: u.employee.department ?? "",
  telephone: u.employee.phone ?? "",
  photo: u.employee.profile_picture ?? null,
  skills: (u.employee.employeeSkills || [])
    .filter((es) => es.skill)
    .map((es) => ({ name: es.skill.name, level: es.level })),
});

/* ---------- Endpoints ---------- */
export const tasksApi = {
  list: async () => (await api("/tasks")).tasks.map(taskFromApi),
  create: async (form) =>
    taskFromApi((await api("/tasks", { method: "POST", body: taskToApi(form) })).task),
  update: async (id, patch) =>
    taskFromApi((await api(`/tasks/${id}`, { method: "PUT", body: taskToApi(patch) })).task),
  setStatus: (id, statut) =>
    api(`/tasks/${id}/status`, {
      method: "PATCH",
      body: { status: TASK_STATUS_INV[statut] ?? statut },
    }),
  remove: (id) => api(`/tasks/${id}`, { method: "DELETE" }),
};

export const projectsApi = {
  list: async () => (await api("/projects")).projects.map(projectFromApi),
  create: async (form) =>
    projectFromApi((await api("/projects", { method: "POST", body: projectToApi(form) })).project),
  update: async (id, patch) =>
    projectFromApi((await api(`/projects/${id}`, { method: "PUT", body: projectToApi(patch) })).project),
  // 409 if the project still has tasks
  remove: (id) => api(`/projects/${id}`, { method: "DELETE" }),
};

export const employeesApi = {
  list: async () =>
    (await api("/employees")).employees
      .filter((u) => u.employee)
      .map(employeeFromUser),
};

const recommendationFromApi = (r) =>
  r
    ? {
        employeeId: num(r.employee_id),
        name: r.name,
        poste: r.profile || "Collaborateur",
        departement: r.department || "",
        skillScore: Number(r.skill_score ?? 0),
        currentTasks: Number(r.current_tasks ?? 0),
        projectedTasks: Number(r.projected_tasks ?? r.current_tasks ?? 0),
        score: Number(r.score ?? 0),
        surplus: Number(r.surplus ?? 0),
        matchedSkills: Number(r.matched_skills ?? 0),
        totalSkills: Number(r.total_skills ?? 0),
        missing: Array.isArray(r.missing) ? r.missing : [],
        strengths: Array.isArray(r.strengths) ? r.strengths : [],
      }
    : null;

export const planFromApi = (data) => ({
  source: data?.source || "ai-service",
  llmUsed: Boolean(data?.llm_used),
  ollamaAvailable: Boolean(data?.ollama_available),
  knownSkills: data?.known_skills || [],
  projectPlans: (data?.project_plans || []).map((pp) => ({
    project: projectFromApi(pp.project),
    suggestedTasks: (pp.suggested_tasks || []).map((t) => ({
      key: t.key,
      projectId: num(t.project_id),
      titre: t.title,
      description: t.description ?? "",
      priorite: PRIORITY[t.priority] ?? t.priority,
      dateLimite: t.due_date,
      requirements: t.requirements || {},
      rationale: t.rationale || "",
      bestEmployee: recommendationFromApi(t.best_employee),
      recommendations: (t.recommendations || []).map(recommendationFromApi),
    })),
    existingTasks: (pp.existing_tasks || []).map((et) => ({
      ...taskFromApi(et),
      requirements: et.requirements || {},
      bestEmployee: recommendationFromApi(et.best_employee),
      recommendations: (et.recommendations || []).map(recommendationFromApi),
    })),
  })),
});

export const recommendApi = {
  health: () => api("/recommend/health"),
  analyze: (text) =>
    api("/recommend/analyze", { method: "POST", body: { text } }),
  recommend: (requirements, top_n = 5) =>
    api("/recommend", { method: "POST", body: { requirements, top_n } }),
  plan: async ({ minTasks = 4, balanceWorkload = true, projectId } = {}) =>
    planFromApi(
      await api("/recommend/plan", {
        method: "POST",
        body: { minTasks, balanceWorkload, projectId },
      }),
    ),
};
