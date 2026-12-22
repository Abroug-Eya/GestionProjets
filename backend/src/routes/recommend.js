// routes/recommend.js
const express = require("express");
const { Op } = require("sequelize");
const router = express.Router();

const authenticate = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");

const { Project, Skill, Task } = require("../models/association");

const AI_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

let skillCache = { names: null, at: 0 };
async function getSkillNames() {
  if (!skillCache.names || Date.now() - skillCache.at > 60000) {
    const rows = await Skill.findAll({ attributes: ["name"] });
    skillCache = { names: new Set(rows.map((r) => r.name)), at: Date.now() };
  }
  return skillCache.names;
}

async function callAI(path, payload, res, method = "POST") {
  let r;
  try {
    const init = {
      method,
      signal: AbortSignal.timeout(120000),
    };
    if (method !== "GET" && payload !== undefined) {
      init.headers = { "Content-Type": "application/json" };
      init.body = JSON.stringify(payload);
    }
    r = await fetch(`${AI_URL}${path}`, init);
  } catch (err) {
    console.error("AI service request failed:", err);
    const timedOut = err.name === "TimeoutError" || err.name === "AbortError";
    return res.status(timedOut ? 504 : 503).json({
      error: timedOut ? "AI service timed out" : "AI service unavailable",
    });
  }

  let data;
  try {
    data = await r.json();
  } catch (err) {
    console.error("AI service returned non-JSON (status %d):", r.status, err);
    return res.status(502).json({ error: "Invalid response from AI service" });
  }
  res.status(r.status).json(data);
}

router.use(authenticate, requireRole("PROJECT_MANAGER", "ADMIN"));

router.get("/health", (req, res) => {
  callAI("/health", undefined, res, "GET");
});

router.post("/analyze", (req, res) => {
  const text = (req.body.text || "").toString().trim();
  if (!text || text.length > 1000) {
    return res.status(400).json({ error: "text must be 1-1000 characters" });
  }
  callAI("/analyze", { text }, res);
});

router.post("/plan", async (req, res) => {
  try {
    const body = req.body || {};
    const rawMin = Number(body.minTasks ?? body.min_tasks ?? 4);
    const minTasks = Number.isFinite(rawMin)
      ? Math.min(10, Math.max(4, Math.trunc(rawMin)))
      : 4;
    const balanceWorkload =
      body.balanceWorkload !== undefined
        ? Boolean(body.balanceWorkload)
        : body.balance_workload !== undefined
          ? Boolean(body.balance_workload)
          : true;

    const projectWhere =
      req.user.role === "PROJECT_MANAGER" ? { created_by: req.user.id } : {};
    if (body.projectId !== undefined && body.projectId !== "all" && body.projectId !== "") {
      if (!/^\d+$/.test(String(body.projectId))) {
        return res.status(400).json({ error: "Invalid projectId" });
      }
      projectWhere.id = Number(body.projectId);
    }

    const projects = await Project.findAll({
      where: projectWhere,
      attributes: ["id", "name", "description", "start_date", "end_date", "status"],
      order: [["id", "ASC"]],
    });

    const projectIds = projects.map((p) => p.id);
    const tasks = projectIds.length
      ? await Task.findAll({
          where: {
            project_id: { [Op.in]: projectIds },
            status: { [Op.ne]: "cancelled" },
          },
          attributes: [
            "id",
            "title",
            "description",
            "status",
            "priority",
            "due_date",
            "project_id",
            "assigned_employee_id",
          ],
          order: [["id", "ASC"]],
        })
      : [];

    return callAI(
      "/plan",
      {
        projects: projects.map((p) => p.get({ plain: true })),
        tasks: tasks.map((t) => t.get({ plain: true })),
        min_tasks: minTasks,
        balance_workload: balanceWorkload,
      },
      res,
    );
  } catch (err) {
    console.error("AI plan error:", err);
    return res.status(500).json({ error: "internal error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const reqs = req.body.requirements;
    const skills = await getSkillNames();
    const valid =
      reqs &&
      typeof reqs === "object" &&
      !Array.isArray(reqs) &&
      Object.keys(reqs).length > 0 &&
      Object.entries(reqs).every(
        ([s, l]) => skills.has(s) && Number.isInteger(l) && l >= 1 && l <= 5,
      );
    if (!valid) return res.status(400).json({ error: "invalid requirements" });
    callAI("/recommend", { requirements: reqs }, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "internal error" });
  }
});

module.exports = router;
