require("dotenv").config();

const path = require("path");

const express = require("express");
const cors = require("cors");
const sequelize = require("./config/config");
const authRoutes = require("./routes/authRoutes");
const profilRoutes = require("./routes/userRoutes");
const employeeRoutes = require("./routes/employeesRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const notificationsRoutes = require("./routes/notificationsRoutes");

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json());

app.use(
  "/uploads",
  express.static(path.join(__dirname, "../uploads"), {
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  }),
);

app.use("/api/auth", authRoutes);
app.use("/api/profil", profilRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/recommend", require("./routes/recommend"));

// Centralized error-handling middleware (must be registered after all routes)
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.message });
  }

  if (err.name === "SequelizeUniqueConstraintError") {
    return res.status(409).json({
      message: err.errors?.[0]?.message || "Resource already exists",
    });
  }

  if (
    err.name === "SequelizeValidationError" ||
    err.name === "SequelizeForeignKeyConstraintError"
  ) {
    return res.status(400).json({
      message: err.errors?.[0]?.message || err.message || "Validation error",
    });
  }

  const status = Number.isInteger(err.status)
    ? err.status
    : Number.isInteger(err.statusCode)
      ? err.statusCode
      : 500;

  if (status >= 500) {
    console.error("Unhandled server error:", err);
  }

  return res.status(status).json({
    message: status >= 500 ? "Server error" : err.message || "Request failed",
  });
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log("Database connected! ✅");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT} ✅`);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

startServer();
