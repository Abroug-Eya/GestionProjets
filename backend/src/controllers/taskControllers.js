const { Op } = require("sequelize");
const {
  sequelize,
  Task,
  Notification,
  Project,
  Employee,
  User,
} = require("../models/association");

const STATUSES = ["pending", "in_progress", "completed", "cancelled"];
const PRIORITIES = ["low", "medium", "high", "urgent"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FIELDS = [
  "title",
  "description",
  "status",
  "priority",
  "due_date",
  "project_id",
  "assigned_employee_id",
];

const isId = (v) => /^\d+$/.test(String(v)) && Number(v) > 0;
const isManager = (req) => req.user.role === "PROJECT_MANAGER";
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// ADMIN manages everything, a PROJECT_MANAGER only the projects they created
const canManage = (req, project) =>
  req.user.role === "ADMIN" ||
  String(project.created_by) === String(req.user.id);

// Includes used by every task query. A manager only sees tasks of their own projects.
const taskInclude = (req) => [
  {
    model: Project,
    as: "project",
    attributes: ["id", "name", "start_date", "end_date", "created_by"],
    ...(isManager(req) && {
      required: true,
      where: { created_by: req.user.id },
    }),
  },
  {
    model: Employee,
    as: "assignedEmployee",
    attributes: ["id", "job_title"],
    required: false,
    include: [{ model: User, as: "user", attributes: ["id", "full_name"] }],
  },
];

// Keeps only known fields; "" and null for assigned_employee_id mean "unassigned"
const pickFields = (body) => {
  const out = {};
  for (const f of FIELDS) if (body[f] !== undefined) out[f] = body[f];
  if (out.title !== undefined) out.title = String(out.title).trim();
  if (out.assigned_employee_id === "") out.assigned_employee_id = null;
  return out;
};

// Returns an error message, or null if the fields are valid
const validateFields = (f) => {
  if (f.title !== undefined && (!f.title || f.title.length > 200)) {
    return "title must be 1-200 characters";
  }
  if (f.status !== undefined && !STATUSES.includes(f.status)) {
    return `status must be one of: ${STATUSES.join(", ")}`;
  }
  if (f.priority !== undefined && !PRIORITIES.includes(f.priority)) {
    return `priority must be one of: ${PRIORITIES.join(", ")}`;
  }
  if (
    f.due_date !== undefined &&
    (!DATE_RE.test(String(f.due_date)) || Number.isNaN(Date.parse(f.due_date)))
  ) {
    return "due_date must be a valid date (YYYY-MM-DD)";
  }
  if (f.project_id !== undefined && !isId(f.project_id)) {
    return "Invalid project_id";
  }
  if (
    f.assigned_employee_id !== undefined &&
    f.assigned_employee_id !== null &&
    !isId(f.assigned_employee_id)
  ) {
    return "Invalid assigned_employee_id";
  }
  return null;
};

const checkDueDate = (project, due) => {
  if (due < project.start_date || due > project.end_date) {
    throw httpError(
      400,
      `due_date must be between ${project.start_date} and ${project.end_date}`,
    );
  }
};

const notifyAssigned = (employeeId, task, t) =>
  Notification.create(
    {
      employee_id: employeeId,
      task_id: task.id,
      message: `You have been assigned a new task: ${task.title}`.slice(0, 255),
      type: "TASK_ASSIGNED",
    },
    { transaction: t },
  );

const sendError = (res, error, label) => {
  if (error.status)
    return res.status(error.status).json({ message: error.message });
  if (error.name === "SequelizeValidationError") {
    return res.status(400).json({ message: error.message });
  }
  console.error(label, error);
  return res.status(500).json({ message: "Server error" });
};

const loadTask = async (req, id) => {
  if (!isId(id)) throw httpError(400, "Invalid task ID");
  const task = await Task.findByPk(id, {
    include: [{ model: Project, as: "project" }],
  });
  if (!task) throw httpError(404, "Task not found");
  return task;
};

const reload = (req, id) => Task.findByPk(id, { include: taskInclude(req) });

// POST /api/tasks
const createTask = async (req, res) => {
  try {
    const body = pickFields(req.body || {});

    if (!body.title || !body.project_id || !body.due_date) {
      return res
        .status(400)
        .json({ message: "title, project_id and due_date are required" });
    }
    const invalid = validateFields(body);
    if (invalid) return res.status(400).json({ message: invalid });

    const project = await Project.findByPk(body.project_id);
    if (!project) throw httpError(404, "Project not found");
    if (!canManage(req, project)) throw httpError(403, "Forbidden");
    checkDueDate(project, body.due_date);

    if (body.assigned_employee_id) {
      const employee = await Employee.findByPk(body.assigned_employee_id);
      if (!employee) throw httpError(404, "Employee not found");
    }

    const task = await sequelize.transaction(async (t) => {
      const created = await Task.create(body, { transaction: t });
      if (created.assigned_employee_id) {
        await notifyAssigned(created.assigned_employee_id, created, t);
      }
      return created;
    });

    return res.status(201).json({
      message: "Task created successfully",
      task: await reload(req, task.id),
    });
  } catch (error) {
    return sendError(res, error, "Error creating task");
  }
};

// GET /api/tasks   (optional filters: project_id, assigned_employee_id, status, priority)
const getTasks = async (req, res) => {
  try {
    const where = {};
    for (const key of [
      "project_id",
      "assigned_employee_id",
      "status",
      "priority",
    ]) {
      if (req.query[key]) where[key] = req.query[key];
    }

    const tasks = await Task.findAll({
      where,
      include: taskInclude(req),
      order: [["due_date", "ASC"]],
    });

    return res.status(200).json({ message: "Request success", tasks });
  } catch (error) {
    return sendError(res, error, "Error fetching tasks");
  }
};

// GET /api/tasks/my   (any logged-in user: tasks assigned to them)
const getMyTasks = async (req, res) => {
  try {
    const employee = await Employee.findOne({
      where: { user_id: req.user.id },
    });
    if (!employee)
      return res.status(200).json({ message: "Request success", tasks: [] });

    const tasks = await Task.findAll({
      where: { assigned_employee_id: employee.id },
      include: [
        {
          model: Project,
          as: "project",
          attributes: ["id", "name", "start_date", "end_date"],
        },
      ],
      order: [["due_date", "ASC"]],
    });

    return res.status(200).json({ message: "Request success", tasks });
  } catch (error) {
    return sendError(res, error, "Error fetching my tasks");
  }
};

// GET /api/tasks/:id
const getTaskById = async (req, res) => {
  try {
    const task = await loadTask(req, req.params.id);
    if (!canManage(req, task.project)) throw httpError(403, "Forbidden");

    return res
      .status(200)
      .json({ message: "Request success", task: await reload(req, task.id) });
  } catch (error) {
    return sendError(res, error, "Error fetching task");
  }
};

// PUT /api/tasks/:id
const updateTask = async (req, res) => {
  try {
    const task = await loadTask(req, req.params.id);
    if (!canManage(req, task.project)) throw httpError(403, "Forbidden");

    const updates = pickFields(req.body || {});
    const invalid = validateFields(updates);
    if (invalid) return res.status(400).json({ message: invalid });

    let project = task.project;
    const projectChanged =
      updates.project_id !== undefined &&
      String(updates.project_id) !== String(task.project_id);
    if (projectChanged) {
      project = await Project.findByPk(updates.project_id);
      if (!project) throw httpError(404, "Project not found");
      if (!canManage(req, project)) throw httpError(403, "Forbidden");
    }
    if (projectChanged || updates.due_date !== undefined) {
      checkDueDate(project, updates.due_date ?? task.due_date);
    }

    const newAssignee = updates.assigned_employee_id;
    if (newAssignee) {
      const employee = await Employee.findByPk(newAssignee);
      if (!employee) throw httpError(404, "Employee not found");
    }
    const newlyAssigned =
      newAssignee && String(newAssignee) !== String(task.assigned_employee_id);

    await sequelize.transaction(async (t) => {
      await task.update(updates, { transaction: t });
      if (newlyAssigned) await notifyAssigned(newAssignee, task, t);
    });

    return res.status(200).json({
      message: "Task updated successfully",
      task: await reload(req, task.id),
    });
  } catch (error) {
    return sendError(res, error, "Error updating task");
  }
};

// PATCH /api/tasks/:id/status   (the assigned employee, or the project's manager/admin)
const updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!STATUSES.includes(status)) {
      return res
        .status(400)
        .json({ message: `status must be one of: ${STATUSES.join(", ")}` });
    }

    const task = await loadTask(req, req.params.id);

    if (req.user.role === "EMPLOYEE") {
      const employee = await Employee.findOne({
        where: { user_id: req.user.id },
      });
      if (
        !employee ||
        String(task.assigned_employee_id) !== String(employee.id)
      ) {
        throw httpError(403, "Forbidden");
      }
    } else if (!canManage(req, task.project)) {
      throw httpError(403, "Forbidden");
    }

    await task.update({ status });

    return res.status(200).json({
      message: "Task status updated successfully",
      task: { id: task.id, status: task.status },
    });
  } catch (error) {
    return sendError(res, error, "Error updating task status");
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const task = await loadTask(req, req.params.id);
    if (!canManage(req, task.project)) throw httpError(403, "Forbidden");

    await task.destroy();

    return res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    return sendError(res, error, "Error deleting task");
  }
};

// GET /api/tasks/search?title=
const searchTasks = async (req, res) => {
  try {
    const title = String(req.query.title || "").trim();
    if (!title) {
      return res
        .status(400)
        .json({ message: "Please provide a task title to search" });
    }

    const tasks = await Task.findAll({
      where: { title: { [Op.iLike]: `%${title}%` } },
      include: taskInclude(req),
      order: [["due_date", "ASC"]],
    });

    return res.status(200).json({ message: "Search successful", tasks });
  } catch (error) {
    return sendError(res, error, "Error searching tasks");
  }
};

// GET /api/tasks/pagination?page=&limit=
const getTasksPagination = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 5, 1), 100);

    const { count, rows: tasks } = await Task.findAndCountAll({
      include: taskInclude(req),
      limit,
      offset: (page - 1) * limit,
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      message: "Request success",
      totalTasks: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      tasks,
    });
  } catch (error) {
    return sendError(res, error, "Error fetching tasks");
  }
};

module.exports = {
  createTask,
  getTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
  searchTasks,
  getTasksPagination,
};
