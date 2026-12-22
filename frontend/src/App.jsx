import { Navigate, Route, Routes, useNavigate, useSearchParams } from "react-router-dom";

/* ---------- Page commune (inscription + connexion) ---------- */
import AuthPage from "./pages/auth/AuthPage.jsx";

/* ---------- Pages employé ---------- */
import {
  EmployeeDashboard,
  EmployeeNotifications,
  EmployeeProfile,
  EmployeeProjects,
} from "./pages/employee/EmployeeConnected.jsx";

/* ---------- Pages chef de projet ---------- */
import ChefDashboard from "./pages/chef/ChefDashboard.jsx";
import ChefTaches from "./pages/chef/ChefTaches.jsx";
import ChefEquipe from "./pages/chef/ChefEquipe.jsx";
import ChefStats from "./pages/chef/ChefStats.jsx";
import ChefAi from "./pages/chef/ChefAi.jsx";
import ChefLayout from "./pages/chef/ChefLayout.jsx";

/* ---------- Pages admin ---------- */
import AdminLogin from "./pages/administrateur/AdminLogin.jsx";
import AdminConnected from "./pages/administrateur/AdminConnected.jsx";

import * as session from "./utils/session.js";
import { loginUser, logout } from "./api/authApi.js";

const { getUser } = session;

function homeOf(user) {
  if (user?.role === "ADMIN") return "/admin/dashboard";
  if (user?.role === "CHEF") return "/chef";
  return "/employee/dashboard";
}

function RequireEmployee({ children }) {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "CHEF" || user.role === "ADMIN")
    return <Navigate to={homeOf(user)} replace />;
  return children;
}

function RequireChef({ children }) {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "CHEF") return <Navigate to={homeOf(user)} replace />;
  return children;
}

function RequireAdmin({ children }) {
  const user = getUser();
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== "ADMIN") return <Navigate to={homeOf(user)} replace />;
  return children;
}

function clearSession() {
  logout();
}

const EMPLOYEE_ROUTES = {
  home: "/employee/dashboard",
  tasks: "/employee/tasks",
  projects: "/employee/projects",
  notifs: "/employee/notifications",
  calendar: "/employee/calendar",
  stats: "/employee/stats",
  settings: "/employee/profile",
};

function displayNameOf(user, fallback = "Employé") {
  if (!user) return fallback;
  const full = [user.prenom, user.nom].filter(Boolean).join(" ");
  return (
    user.displayName ||
    user.fullName ||
    user.name ||
    full ||
    user.nom ||
    user.username ||
    (user.email ? user.email.split("@")[0] : "") ||
    fallback
  );
}

function useEmployeeActions() {
  const navigate = useNavigate();
  return {
    onNavigate: (id) => EMPLOYEE_ROUTES[id] && navigate(EMPLOYEE_ROUTES[id]),
    onLogout: () => {
      clearSession();
      navigate("/login", { replace: true });
    },
    goTask: (taskId) =>
      navigate(
        taskId != null
          ? `/employee/dashboard?task=${taskId}`
          : EMPLOYEE_ROUTES.home,
      ),
  };
}

function EmployeeDashboardRoute({ section = "home" }) {
  const { onNavigate, onLogout } = useEmployeeActions();
  const [params] = useSearchParams();
  const taskParam = params.get("task");
  const initialOpenTaskId = taskParam ? Number(taskParam) : null;
  return (
    <EmployeeDashboard
      displayName={displayNameOf(getUser())}
      section={section}
      initialOpenTaskId={initialOpenTaskId}
      onNavigate={onNavigate}
      onLogout={onLogout}
    />
  );
}

function EmployeeNotificationsRoute() {
  const { onNavigate, onLogout, goTask } = useEmployeeActions();
  return (
    <EmployeeNotifications
      displayName={displayNameOf(getUser())}
      onNavigate={onNavigate}
      onOpenTask={goTask}
      onLogout={onLogout}
    />
  );
}

function EmployeeProjectsRoute() {
  const { onNavigate, onLogout, goTask } = useEmployeeActions();
  return (
    <EmployeeProjects
      displayName={displayNameOf(getUser())}
      onNavigate={onNavigate}
      onOpenTask={(taskId) => goTask(taskId)}
      onOpenProject={() => {}}
      onLogout={onLogout}
    />
  );
}

function EmployeeProfileRoute() {
  const { onNavigate, onLogout } = useEmployeeActions();
  return (
    <EmployeeProfile
      displayName={displayNameOf(getUser())}
      onNavigate={onNavigate}
      onLogout={onLogout}
    />
  );
}

async function adminLoginRequest({ email, password }) {
  const user = await loginUser({ email, mdp: password });
  if (user.role !== "ADMIN")
    throw new Error("Accès réservé aux administrateurs.");
  return user;
}

function AdminLoginRoute() {
  const navigate = useNavigate();
  const user = getUser();
  if (user?.role === "ADMIN") return <Navigate to="/admin/dashboard" replace />;

  return (
    <AdminLogin
      onSubmit={adminLoginRequest}
      onLogin={(admin) => {
        session.saveUser(admin);
        navigate("/admin/dashboard", { replace: true });
      }}
    />
  );
}

function AdminDashboardRoute() {
  const navigate = useNavigate();
  return (
    <AdminConnected
      displayName={displayNameOf(getUser(), "Admin")}
      onLogout={() => {
        clearSession();
        navigate("/admin/login", { replace: true });
      }}
    />
  );
}

export default function App() {
  return (
    <Routes>
      {/* ===== Routes communes ===== */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route element={<AuthPage />}>
        <Route path="/login" element={null} />
      </Route>
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route path="/chef/register" element={<Navigate to="/login" replace />} />

      {/* ===== EMPLOYÉ ===== */}
      <Route
        path="/employee/dashboard"
        element={
          <RequireEmployee>
            <EmployeeDashboardRoute section="home" />
          </RequireEmployee>
        }
      />
      <Route
        path="/employee/tasks"
        element={
          <RequireEmployee>
            <EmployeeDashboardRoute section="tasks" />
          </RequireEmployee>
        }
      />
      <Route
        path="/employee/calendar"
        element={
          <RequireEmployee>
            <EmployeeDashboardRoute section="calendar" />
          </RequireEmployee>
        }
      />
      <Route
        path="/employee/stats"
        element={
          <RequireEmployee>
            <EmployeeDashboardRoute section="stats" />
          </RequireEmployee>
        }
      />
      <Route
        path="/employee/projects"
        element={
          <RequireEmployee>
            <EmployeeProjectsRoute />
          </RequireEmployee>
        }
      />
      <Route
        path="/employee/notifications"
        element={
          <RequireEmployee>
            <EmployeeNotificationsRoute />
          </RequireEmployee>
        }
      />
      <Route
        path="/employee/profile"
        element={
          <RequireEmployee>
            <EmployeeProfileRoute />
          </RequireEmployee>
        }
      />

      {/* ===== CHEF DE PROJET ===== */}
      <Route
        path="/chef"
        element={
          <RequireChef>
            <ChefLayout />
          </RequireChef>
        }
      >
        <Route index element={<ChefDashboard />} />
        <Route path="taches" element={<ChefTaches />} />
        <Route path="equipe" element={<ChefEquipe />} />
        <Route path="statistiques" element={<ChefStats />} />
        <Route path="ia" element={<ChefAi />} />
      </Route>
      <Route path="/chef/dashboard" element={<Navigate to="/chef" replace />} />

      {/* ===== ADMIN ===== */}
      <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
      <Route path="/admin/login" element={<AdminLoginRoute />} />
      <Route
        path="/admin/dashboard"
        element={
          <RequireAdmin>
            <AdminDashboardRoute />
          </RequireAdmin>
        }
      />

      {/* Route inconnue */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
