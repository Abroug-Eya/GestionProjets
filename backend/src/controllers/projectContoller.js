const { Op } = require("sequelize");
const { Project, Task, User, Employee } = require("../models/association");

const STATUSES = ["planned", "in_progress", "completed", "cancelled"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FIELDS = ["name", "description", "start_date", "end_date", "status"];

const isId = (v) => /^\d+$/.test(String(v)) && Number(v) > 0;
const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// A PROJECT_MANAGER only works on their own projects; ADMIN on all of them
const scopeWhere = (req) =>
  req.user.role === "PROJECT_MANAGER" ? { created_by: req.user.id } : {};

const canManage = (req, project) =>
  req.user.role === "ADMIN" ||
  String(project.created_by) === String(req.user.id);

const validateFields = (f) => {
  if (
    f.name !== undefined &&
    (!String(f.name).trim() || String(f.name).length > 150)
  ) {
    return "name must be 1-150 characters";
  }
  for (const key of ["start_date", "end_date"]) {
    if (
      f[key] !== undefined &&
      (!DATE_RE.test(String(f[key])) || Number.isNaN(Date.parse(f[key])))
    ) {
      return `${key} must be a valid date (YYYY-MM-DD)`;
    }
  }
  if (f.status !== undefined && !STATUSES.includes(f.status)) {
    return `status must be one of: ${STATUSES.join(", ")}`;
  }
  return null;
};

const sendError = (res, error, label) => {
  if (error.status)
    return res.status(error.status).json({ message: error.message });
  if (error.name === "SequelizeUniqueConstraintError") {
    return res
      .status(409)
      .json({ message: "A project with this name already exists" });
  }
  if (error.name === "SequelizeValidationError") {
    return res.status(400).json({ message: error.message });
  }
  console.error(label, error);
  return res.status(500).json({ message: "Server error" });
};

const loadProject = async (id) => {
  if (!isId(id)) throw httpError(400, "Invalid project ID");
  const project = await Project.findByPk(id);
  if (!project) throw httpError(404, "Project was not found!");
  return project;
};

const createProject = async (req, res) => {
  try {
    const body = req.body || {};
    const { name, start_date, end_date } = body;

    if (!name || !start_date || !end_date) {
      return res
        .status(400)
        .json({ message: "name, start_date and end_date are required" });
    }
    const invalid = validateFields(body);
    if (invalid) return res.status(400).json({ message: invalid });

    if (end_date < start_date) {
      return res.status(400).json({
        message: "La date de fin doit être supérieure ou égale à la date de début.",
      });
    }

    const project = await Project.create({
      name: String(name).trim(),
      description: body.description,
      start_date,
      end_date,
      status: body.status, // optional: defaults to "planned"
      created_by: req.user.id,
    });

    return res
      .status(201)
      .json({ message: "Project created successfully!", project });
  } catch (error) {
    return sendError(res, error, "Error creating project:");
  }
};

const getProjects = async (req, res) => {
  try {
    const projects = await Project.findAll({
      where: scopeWhere(req),
      order: [["id", "ASC"]],
    });
    return res.status(200).json({ message: "request success", projects });
  } catch (error) {
    return sendError(res, error, "Error getting projects");
  }
};

const getProjectById = async (req, res) => {
  try {
    const project = await loadProject(req.params.id);
    if (!canManage(req, project)) throw httpError(403, "Forbidden");
    return res.status(200).json({ message: "Request successful", project });
  } catch (error) {
    return sendError(res, error, "Error getting project:");
  }
};

const updateProject = async (req, res) => {
  try {
    const project = await loadProject(req.params.id);
    if (!canManage(req, project)) throw httpError(403, "Forbidden");

    const updates = {};
    for (const field of FIELDS) {
      if (req.body?.[field] !== undefined) updates[field] = req.body[field];
    }
    if (updates.name !== undefined) updates.name = String(updates.name).trim();

    const invalid = validateFields(updates);
    if (invalid) return res.status(400).json({ message: invalid });

    const nextStart = updates.start_date ?? project.start_date;
    const nextEnd = updates.end_date ?? project.end_date;
    if (nextEnd < nextStart) {
      return res.status(400).json({
        message: "La date de fin doit être supérieure ou égale à la date de début.",
      });
    }

    if (updates.start_date !== undefined || updates.end_date !== undefined) {
      const outsideTasks = await Task.count({
        where: {
          project_id: project.id,
          [Op.or]: [
            { due_date: { [Op.lt]: nextStart } },
            { due_date: { [Op.gt]: nextEnd } },
          ],
        },
      });
      if (outsideTasks > 0) {
        return res.status(400).json({
          message: "Des tâches ont une date limite hors de ces dates.",
        });
      }
    }

    await project.update(updates);

    return res
      .status(200)
      .json({ message: "Project updated successfully!", project });
  } catch (error) {
    return sendError(res, error, "Error updating project:");
  }
};

const deleteProject = async (req, res) => {
  try {
    const project = await loadProject(req.params.id);
    if (!canManage(req, project)) throw httpError(403, "Forbidden");

    // tasks.project_id is ON DELETE CASCADE: refuse instead of silently wiping tasks
    const tasksCount = await Task.count({ where: { project_id: project.id } });
    if (tasksCount > 0) {
      return res.status(409).json({
        message: "Cannot delete project: it still has tasks",
        tasksCount,
      });
    }

    await project.destroy();
    return res.status(200).json({ message: "Project deleted successfully!" });
  } catch (error) {
    return sendError(res, error, "Error deleting project:");
  }
};

const searchProjects = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    if (!search) {
      return res.status(400).json({ message: "Search parameter is required" });
    }

    const conditions = [
      { name: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } },
    ];
    if (STATUSES.includes(search)) conditions.push({ status: search });
    if (/^\d+$/.test(search)) conditions.push({ id: Number(search) });
    if (DATE_RE.test(search))
      conditions.push({ start_date: search }, { end_date: search });

    const projects = await Project.findAll({
      where: { [Op.and]: [scopeWhere(req), { [Op.or]: conditions }] },
    });

    return res.status(200).json({ message: "Search successful", projects });
  } catch (error) {
    return sendError(res, error, "Error searching projects:");
  }
};

const getProjectsPaginated = async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

    const projects = await Project.findAll({
      where: scopeWhere(req),
      limit,
      offset,
      order: [["id", "ASC"]],
    });

    return res.status(200).json({ message: "Request successful", projects });
  } catch (error) {
    return sendError(res, error, "Error getting projects:");
  }
};

// GET /api/projects/my  (employee view)
// Projects in which the logged-in employee has at least one task, with every task
// of the project (mine: true on theirs) and the team (manager + assigned employees).
const getMyProjects = async (req, res) => {
  try {
    const employee = await Employee.findOne({
      where: { user_id: req.user.id },
    });
    if (!employee)
      return res
        .status(200)
        .json({ message: "Request successful", projects: [] });

    const mine = await Task.findAll({
      where: { assigned_employee_id: employee.id },
      attributes: ["project_id"],
      group: ["project_id"],
      raw: true,
    });
    const ids = mine.map((r) => r.project_id);
    if (ids.length === 0)
      return res
        .status(200)
        .json({ message: "Request successful", projects: [] });

    const rows = await Project.findAll({
      where: { id: { [Op.in]: ids } },
      include: [
        { model: User, as: "creator", attributes: ["id", "full_name"] },
        {
          model: Task,
          as: "tasks",
          include: [
            {
              model: Employee,
              as: "assignedEmployee",
              attributes: ["id", "job_title"],
              include: [
                { model: User, as: "user", attributes: ["id", "full_name"] },
              ],
            },
          ],
        },
      ],
      order: [
        ["id", "ASC"],
        [{ model: Task, as: "tasks" }, "due_date", "ASC"],
      ],
    });

    const projects = rows.map((p) => {
      const members = new Map();
      if (p.creator) {
        members.set(`m${p.creator.id}`, {
          id: p.creator.id,
          full_name: p.creator.full_name,
          job_title: "Chef de projet",
          is_manager: true,
          me: false,
        });
      }
      for (const t of p.tasks) {
        const e = t.assignedEmployee;
        if (e && !members.has(`e${e.id}`)) {
          members.set(`e${e.id}`, {
            id: e.id,
            full_name: e.user?.full_name ?? "",
            job_title: e.job_title,
            is_manager: false,
            me: String(e.id) === String(employee.id),
          });
        }
      }

      return {
        id: p.id,
        name: p.name,
        description: p.description,
        start_date: p.start_date,
        end_date: p.end_date,
        status: p.status,
        members: [...members.values()],
        tasks: p.tasks.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          priority: t.priority,
          due_date: t.due_date,
          assigned_employee_id: t.assigned_employee_id,
          mine: String(t.assigned_employee_id) === String(employee.id),
        })),
      };
    });

    return res.status(200).json({ message: "Request successful", projects });
  } catch (error) {
    return sendError(res, error, "Error getting my projects:");
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  getProjectsPaginated,
  getMyProjects,
  updateProject,
  deleteProject,
  searchProjects,
};
