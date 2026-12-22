const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { sequelize, User, Employee, Project } = require("../models/association");

const USER_STATUSES = ["active", "inactive", "en congé"];
const isId = (v) => /^\d+$/.test(String(v)) && Number(v) > 0;

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from .env");
  }
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1h",
  });
};

const publicUser = (user) => {
  const { password, ...rest } = user.toJSON();
  return rest;
};

// Returns an error message, or null if the body is valid
const validateAccount = ({ full_name, email, password }) => {
  if (!full_name || !email || !password) {
    return "full_name, email and password are required";
  }
  if (String(full_name).trim().length < 2) return "Full name is too short";
  if (!EMAIL_REGEX.test(String(email).trim())) return "Invalid email address";
  if (String(password).length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  return null;
};

// POST /api/auth/register  (public: always creates an EMPLOYEE)
const register = async (req, res) => {
  try {
    const body = req.body || {};
    const validationError = validateAccount(body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const email = String(body.email).trim().toLowerCase();
    const existUser = await User.findOne({
      where: { email },
      attributes: ["id"],
    });
    if (existUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(String(body.password), 10);
    const jobTitle = body.job_title ? String(body.job_title).trim() : null;

    const user = await sequelize.transaction(async (t) => {
      const created = await User.create(
        {
          full_name: String(body.full_name).trim(),
          email,
          password: hashedPassword,
          role: "EMPLOYEE",
        },
        { transaction: t },
      );
      await Employee.create(
        { user_id: created.id, job_title: jobTitle },
        { transaction: t },
      );
      return created;
    });

    return res.status(201).json({
      message: "Account created successfully",
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Register error:", error);
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ message: "User already exists" });
    }
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/login  (all roles)
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({
      where: { email: String(email).trim().toLowerCase() },
    });

    const isPasswordValid =
      user && (await bcrypt.compare(String(password), user.password));

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.status === "inactive") {
      return res.status(403).json({ message: "This account is inactive" });
    }

    return res.status(200).json({
      message: "Login successful",
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/managers  (ADMIN only) creates a PROJECT_MANAGER account
const createManager = async (req, res) => {
  try {
    const body = req.body || {};
    const validationError = validateAccount(body);
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const email = String(body.email).trim().toLowerCase();
    if (await User.findOne({ where: { email }, attributes: ["id"] })) {
      return res.status(409).json({ message: "User already exists" });
    }

    const user = await User.create({
      full_name: String(body.full_name).trim(),
      email,
      password: await bcrypt.hash(String(body.password), 10),
      role: "PROJECT_MANAGER",
    });

    return res.status(201).json({
      message: "Project manager created successfully",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Create manager error:", error);
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

// GET /api/auth/users  (ADMIN only)
const listUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ["password"] },
      include: [
        {
          model: Employee,
          as: "employee",
          attributes: ["id", "job_title", "department", "phone", "profile_picture"],
          required: false,
        },
      ],
      order: [["id", "ASC"]],
    });
    return res.status(200).json({ users });
  } catch (error) {
    console.error("List users error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/auth/users/:id/status  (ADMIN only)
const updateUserStatus = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const { status } = req.body || {};
    if (!USER_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `status must be one of: ${USER_STATUSES.join(", ")}`,
      });
    }

    if (String(req.params.id) === String(req.user.id) && status === "inactive") {
      return res.status(400).json({
        message: "You cannot deactivate your own admin account",
      });
    }

    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await user.update({ status });
    return res.status(200).json({
      message: "User status updated successfully",
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Update user status error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/auth/managers/:id  (ADMIN only)
const deleteManager = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ message: "Invalid manager ID" });
    }
    const user = await User.findByPk(req.params.id);
    if (!user || user.role !== "PROJECT_MANAGER") {
      return res.status(404).json({ message: "Project manager not found" });
    }
    const projectsCount = await Project.count({ where: { created_by: user.id } });
    if (projectsCount > 0) {
      return res.status(409).json({
        message: "Cannot delete project manager: they still own projects",
      });
    }
    await user.destroy();
    return res.status(200).json({ message: "Project manager deleted successfully" });
  } catch (error) {
    console.error("Delete manager error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  register,
  login,
  createManager,
  listUsers,
  updateUserStatus,
  deleteManager,
};
