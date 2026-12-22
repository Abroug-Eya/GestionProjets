const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const requireAdmin = require("../middlewares/requireAdmin");
const requireRole = require("../middlewares/requireRole");

const {
  getEmployees,
  getEmployeeById,
  searchEmployees,
  deleteEmployee,
} = require("../controllers/employeesController");

// Project managers need the list to assign tasks
const staff = [authMiddleware, requireRole("PROJECT_MANAGER", "ADMIN")];

router.get("/search", ...staff, searchEmployees);
router.get("/", ...staff, getEmployees);
router.get("/:id", ...staff, getEmployeeById);

// Only admins can delete an employee and the associated user
router.delete("/:id", authMiddleware, requireAdmin, deleteEmployee);

module.exports = router;
