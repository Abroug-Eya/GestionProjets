import { api } from "./client.js";

export const adminApi = {
  listUsers: async () => (await api("/auth/users")).users,
  updateUserStatus: (id, status) =>
    api(`/auth/users/${id}/status`, { method: "PATCH", body: { status } }),
  createManager: ({ full_name, email, password }) =>
    api("/auth/managers", {
      method: "POST",
      body: { full_name, email, password },
    }),
  createEmployee: ({ full_name, email, password, job_title }) =>
    api("/auth/register", {
      method: "POST",
      auth: false,
      body: {
        full_name,
        email,
        password,
        ...(job_title ? { job_title } : {}),
      },
    }),
  deleteManager: (id) => api(`/auth/managers/${id}`, { method: "DELETE" }),
  listEmployees: async () => (await api("/employees")).employees,
  deleteEmployee: (id) => api(`/employees/${id}`, { method: "DELETE" }),
  listProjects: async () => (await api("/projects")).projects,
  deleteProject: (id) => api(`/projects/${id}`, { method: "DELETE" }),
  listTasks: async () => (await api("/tasks")).tasks,
  getProfile: async () => (await api("/profil")).user,
  updateProfile: async (body) =>
    (await api("/profil", { method: "PUT", body })).user,
};
