// src/api/employeeApi.js
// Employee side: backend (English, snake_case) -> the shapes the employee pages expect.
import { api } from "./client.js";
import { tasksApi } from "./chefApi.js";

// "cancelled" has no column in the employee UI: those tasks are left out
const STATUS = {
  pending: "Non commencée",
  in_progress: "En cours",
  completed: "Terminée",
};
const PRIORITY = { low: "Faible", medium: "Moyenne", high: "Haute", urgent: "Urgente" };

const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));

/* ---------- Tâches : GET /api/tasks/my ---------- */
const taskFromApi = (t) => ({
  id: num(t.id),
  title: t.title,
  project: t.project?.name ?? "—",
  priority: PRIORITY[t.priority] ?? t.priority,
  due: t.due_date,
  status: STATUS[t.status],
});

export const myTasks = async () =>
  (await api("/tasks/my")).tasks.filter((t) => STATUS[t.status]).map(taskFromApi);

// Same endpoint as the chef: PATCH /api/tasks/:id/status (allowed for the assigned employee)
export const setMyTaskStatus = (id, status) => tasksApi.setStatus(id, status);

/* ---------- Projets : GET /api/projects/my ---------- */
const projectFromApi = (p) => {
  const manager = p.members.find((m) => m.is_manager);
  return {
    id: num(p.id),
    name: p.name,
    description: p.description ?? "",
    chef: manager?.full_name ?? "—",
    due: p.end_date,
    // manager ids are User ids, employee ids are Employee ids: prefix to keep keys unique
    members: p.members.map((m) => ({
      id: `${m.is_manager ? "m" : "e"}${m.id}`,
      name: m.full_name || "—",
      role: m.job_title || "Membre",
      me: m.me || undefined,
    })),
    tasks: p.tasks
      .filter((t) => STATUS[t.status])
      .map((t) => ({
        id: num(t.id),
        title: t.title,
        status: STATUS[t.status],
        due: t.due_date,
        mine: t.mine,
      })),
  };
};

export const myProjects = async () =>
  (await api("/projects/my")).projects.map(projectFromApi);

/* ---------- Notifications : /api/notifications ---------- */
const NOTIF = {
  TASK_ASSIGNED: { type: "assignation", title: "Nouvelle tâche assignée" },
  DEADLINE_APPROACHING: { type: "echeance", title: "Échéance proche" },
};

const notifFromApi = (n) => ({
  id: num(n.id),
  type: NOTIF[n.type]?.type ?? "systeme",
  title: NOTIF[n.type]?.title ?? "Notification",
  text: n.message,
  date: n.createdAt,
  read: n.is_read,
  taskId: num(n.task_id),
});

export const myNotifications = async () =>
  (await api("/notifications?limit=100")).notifications.map(notifFromApi);

export const markNotificationRead = (id) =>
  api(`/notifications/${id}/read`, { method: "PATCH" });

export const markAllNotificationsRead = () =>
  api("/notifications/read-all", { method: "PATCH" });

export const deleteNotification = (id) =>
  api(`/notifications/${id}`, { method: "DELETE" });

export const myUnreadCount = async () => {
  try {
    const res = await api("/notifications?limit=1&unread=true");
    return res.unread ?? 0;
  } catch {
    return 0;
  }
};

/* ---------- Profil : GET / PUT /api/profil ---------- */
export const getMyProfile = async () => (await api("/profil")).user;

export const updateMyProfile = async (formData) =>
  (await api("/profil", { method: "PUT", body: formData })).user;
