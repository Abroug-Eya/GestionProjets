const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");

const {
  createTask,
  getTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
  searchTasks,
  getTasksPagination,
} = require("../controllers/taskControllers");

const staff = [authMiddleware, requireRole("PROJECT_MANAGER", "ADMIN")];

// Any logged-in user (employee view)
router.get("/my", authMiddleware, getMyTasks);
router.patch("/:id/status", authMiddleware, updateTaskStatus);

// Project manager + admin (fixed paths MUST stay before "/:id")
router.get("/search", ...staff, searchTasks);
router.get("/pagination", ...staff, getTasksPagination);
router.post("/", ...staff, createTask);
router.get("/", ...staff, getTasks);
router.get("/:id", ...staff, getTaskById);
router.put("/:id", ...staff, updateTask);
router.delete("/:id", ...staff, deleteTask);

module.exports = router;
