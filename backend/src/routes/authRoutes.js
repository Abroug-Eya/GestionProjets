const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const requireAdmin = require("../middlewares/requireAdmin");
const {
  register,
  login,
  createManager,
  listUsers,
  updateUserStatus,
  deleteManager,
} = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.post("/managers", authMiddleware, requireAdmin, createManager);
router.get("/users", authMiddleware, requireAdmin, listUsers);
router.patch("/users/:id/status", authMiddleware, requireAdmin, updateUserStatus);
router.delete("/managers/:id", authMiddleware, requireAdmin, deleteManager);

module.exports = router;
