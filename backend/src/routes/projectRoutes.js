const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const requireRole = require("../middlewares/requireRole");

const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  searchProjects,
  getProjectsPaginated,
  getMyProjects,
} = require("../controllers/projectContoller");

const staff = [authMiddleware, requireRole("PROJECT_MANAGER", "ADMIN")];

// Employee view (any logged-in user)
router.get("/my", authMiddleware, getMyProjects);
router.get("/my-view", authMiddleware, getMyProjects);

// Project manager + admin (fixed paths MUST stay before "/:id")
router.get("/paginated", ...staff, getProjectsPaginated);
router.get("/search", ...staff, searchProjects);
router.post("/", ...staff, createProject);
router.get("/", ...staff, getProjects);
router.get("/:id", ...staff, getProjectById);
router.put("/:id", ...staff, updateProject);
router.delete("/:id", ...staff, deleteProject);

module.exports = router;
