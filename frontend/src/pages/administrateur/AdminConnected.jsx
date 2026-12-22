import { useCallback, useEffect, useMemo, useState } from "react";
import AdminDashboard from "./AdminDashboard.jsx";
import { adminApi } from "../../api/adminApi.js";
import * as session from "../../utils/session.js";

const ROLE_MAP = {
  ADMIN: "ADMIN",
  PROJECT_MANAGER: "CHEF",
  EMPLOYEE: "EMPLOYEE",
};

const TASK_STATUS = {
  pending: "Non commencée",
  in_progress: "En cours",
  completed: "Terminée",
  cancelled: "Annulée",
};

const TASK_PRIORITY = {
  low: "Faible",
  medium: "Moyenne",
  high: "Haute",
  urgent: "Urgente",
};

const num = (v) => (v === null || v === undefined || v === "" ? null : Number(v));

export default function AdminConnected({ displayName, onLogout }) {
  const [rawUsers, setRawUsers] = useState([]);
  const [rawProjects, setRawProjects] = useState([]);
  const [rawTasks, setRawTasks] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const currentUser = session.getUser();

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [uList, pList, tList, prof] = await Promise.all([
        adminApi.listUsers(),
        adminApi.listProjects(),
        adminApi.listTasks(),
        adminApi.getProfile().catch(() => null),
      ]);
      setRawUsers(uList || []);
      setRawProjects(pList || []);
      setRawTasks(tList || []);
      if (prof) setProfile(prof);
    } catch (err) {
      setError(err.message || "Erreur lors du chargement des données.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const users = useMemo(
    () =>
      rawUsers.map((u) => ({
        id: num(u.id),
        name: u.full_name,
        email: u.email,
        role: ROLE_MAP[u.role] ?? "EMPLOYEE",
        status: u.status || "active",
        active: u.status !== "inactive",
        employeeId: num(u.employee?.id),
        jobTitle: u.employee?.job_title ?? "",
        department: u.employee?.department ?? "",
        phone: u.employee?.phone ?? "",
      })),
    [rawUsers],
  );

  const empToUserId = useMemo(() => {
    const map = {};
    for (const u of users) {
      if (u.employeeId != null) map[u.employeeId] = u.id;
    }
    return map;
  }, [users]);

  const projects = useMemo(
    () =>
      rawProjects.map((p) => ({
        id: num(p.id),
        name: p.name,
        description: p.description ?? "",
        startDate: p.start_date,
        due: p.end_date,
        chefId: num(p.created_by),
        apiStatus: p.status,
      })),
    [rawProjects],
  );

  const tasks = useMemo(
    () =>
      rawTasks.map((t) => {
        const empId = num(t.assigned_employee_id);
        const assigneeUserId =
          num(t.assignedEmployee?.user?.id) ??
          (empId != null ? (empToUserId[empId] ?? null) : null);
        return {
          id: num(t.id),
          title: t.title,
          description: t.description ?? "",
          projectId: num(t.project_id),
          assigneeId: assigneeUserId,
          status: TASK_STATUS[t.status] ?? t.status,
          priority: TASK_PRIORITY[t.priority] ?? t.priority,
          due: t.due_date,
        };
      }),
    [rawTasks, empToUserId],
  );

  const handleInvite = async ({ name, email, password, role, jobTitle }) => {
    if (role === "CHEF") {
      await adminApi.createManager({ full_name: name, email, password });
    } else {
      await adminApi.createEmployee({
        full_name: name,
        email,
        password,
        job_title: jobTitle,
      });
    }
    await loadAll();
  };

  const handleChangeStatus = async (user, nextStatus) => {
    await adminApi.updateUserStatus(user.id, nextStatus);
    setRawUsers((prev) =>
      prev.map((u) => (Number(u.id) === Number(user.id) ? { ...u, status: nextStatus } : u)),
    );
  };

  const handleDeleteUser = async (user) => {
    if (user.role === "EMPLOYEE") {
      if (!user.employeeId) throw new Error("Profil employé introuvable.");
      await adminApi.deleteEmployee(user.employeeId);
    } else if (user.role === "CHEF") {
      await adminApi.deleteManager(user.id);
    } else {
      return;
    }
    await loadAll();
  };

  const handleDeleteProject = async (project) => {
    await adminApi.deleteProject(project.id);
    await loadAll();
  };

  const handleUpdateProfile = async (payload) => {
    const updated = await adminApi.updateProfile(payload);
    setProfile(updated);
    if (currentUser) {
      session.saveUser({
        ...currentUser,
        nom: updated.full_name,
        email: updated.email,
      });
    }
    await loadAll();
  };

  return (
    <AdminDashboard
      displayName={profile?.full_name || displayName}
      currentUserId={currentUser?.id}
      profile={profile}
      users={users}
      projects={projects}
      tasks={tasks}
      loading={loading}
      error={error}
      onReload={loadAll}
      onInvite={handleInvite}
      onChangeStatus={handleChangeStatus}
      onDeleteUser={handleDeleteUser}
      onDeleteProject={handleDeleteProject}
      onUpdateProfile={handleUpdateProfile}
      onLogout={onLogout}
    />
  );
}
