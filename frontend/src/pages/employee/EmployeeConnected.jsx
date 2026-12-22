// src/pages/employee/EmployeeConnected.jsx
// Loads live data from the backend, then mounts the employee pages cleanly.
import { useCallback, useEffect, useState } from "react";
import EmployeeDashboardPage from "./EmployeeDashboard.jsx";
import EmployeeProjectsPage from "./EmployeeProjects.jsx";
import EmployeeNotificationsPage from "./EmployeeNotifications.jsx";
import EmployeeProfilePage from "./EmployeeProfile.jsx";
import {
  deleteNotification,
  markAllNotificationsRead,
  markNotificationRead,
  myNotifications,
  myProjects,
  myTasks,
  myUnreadCount,
  setMyTaskStatus,
} from "../../api/employeeApi.js";

function useLoad(fetcher) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, error: "", loading: true });
    fetcher()
      .then(
        (data) => !cancelled && setState({ data, error: "", loading: false }),
      )
      .catch(
        (err) =>
          !cancelled &&
          setState({ data: null, error: err.message, loading: false }),
      );
    return () => {
      cancelled = true;
    };
  }, [fetcher, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}

function Status({ text, error, onRetry }) {
  return (
    <main style={{ padding: 40 }} role={error ? "alert" : "status"}>
      <p>{error || text}</p>
      {error && <button onClick={onRetry}>Réessayer</button>}
    </main>
  );
}

export function EmployeeDashboard(props) {
  const loadWithUnread = useCallback(async () => {
    const [tasks, unreadCount] = await Promise.all([myTasks(), myUnreadCount()]);
    return { tasks, unreadCount };
  }, []);

  const { data, error, loading, reload } = useLoad(loadWithUnread);
  const [actionError, setActionError] = useState("");

  if (loading) return <Status text="Chargement de vos tâches…" />;
  if (error) return <Status error={error} onRetry={reload} />;

  return (
    <EmployeeDashboardPage
      {...props}
      tasks={data.tasks}
      unreadCount={data.unreadCount}
      actionError={actionError}
      onStatusChange={(id, status) => {
        setActionError("");
        setMyTaskStatus(id, status).catch((err) => {
          setActionError(err.message);
          reload();
        });
      }}
    />
  );
}

export function EmployeeProjects(props) {
  const loadWithUnread = useCallback(async () => {
    const [projects, unreadCount] = await Promise.all([
      myProjects(),
      myUnreadCount(),
    ]);
    return { projects, unreadCount };
  }, []);

  const { data, error, loading, reload } = useLoad(loadWithUnread);
  if (loading) return <Status text="Chargement de vos projets…" />;
  if (error) return <Status error={error} onRetry={reload} />;
  return (
    <EmployeeProjectsPage
      {...props}
      projects={data.projects}
      unreadCount={data.unreadCount}
    />
  );
}

export function EmployeeNotifications(props) {
  const { data, error, loading, reload } = useLoad(myNotifications);
  const [actionError, setActionError] = useState("");

  if (loading) return <Status text="Chargement des notifications…" />;
  if (error) return <Status error={error} onRetry={reload} />;

  return (
    <EmployeeNotificationsPage
      {...props}
      notifications={data}
      actionError={actionError}
      onMarkRead={(id, read) => {
        if (!read) return;
        setActionError("");
        markNotificationRead(id).catch((err) => {
          setActionError(err.message);
          reload();
        });
      }}
      onMarkAllRead={() => {
        setActionError("");
        markAllNotificationsRead().catch((err) => {
          setActionError(err.message);
          reload();
        });
      }}
      onDelete={(id) => {
        setActionError("");
        deleteNotification(id).catch((err) => {
          setActionError(err.message);
          reload();
        });
      }}
    />
  );
}

export function EmployeeProfile(props) {
  const { data: unreadCount } = useLoad(myUnreadCount);
  return <EmployeeProfilePage {...props} unreadCount={unreadCount || 0} />;
}
