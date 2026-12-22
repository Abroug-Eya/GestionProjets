const { Notification, Employee } = require("../models/association");

const isId = (v) => /^\d+$/.test(String(v)) && Number(v) > 0;

const getEmployee = (req) =>
  Employee.findOne({ where: { user_id: req.user.id } });

// GET /api/notifications?page=&limit=&unread=true
const getNotifications = async (req, res) => {
  try {
    const employee = await getEmployee(req);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);
    const where = { employee_id: employee.id };
    if (req.query.unread === "true") where.is_read = false;

    const result = await Notification.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });
    const unread = await Notification.count({
      where: { employee_id: employee.id, is_read: false },
    });

    return res.status(200).json({
      notifications: result.rows,
      total: result.count,
      unread,
      page,
      limit,
      totalPages: Math.ceil(result.count / limit),
    });
  } catch (error) {
    console.error("Error retrieving notifications:", error);
    return res.status(500).json({ message: "Error retrieving notifications" });
  }
};

// PATCH /api/notifications/:id/read
const markAsRead = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notification ID" });
    }
    const employee = await getEmployee(req);
    if (!employee)
      return res.status(404).json({ message: "Employee not found" });

    const [updated] = await Notification.update(
      { is_read: true },
      { where: { id: req.params.id, employee_id: employee.id } },
    );
    if (!updated)
      return res.status(404).json({ message: "Notification not found" });

    return res.status(200).json({ message: "Notification marked as read" });
  } catch (error) {
    console.error("Error marking notification:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/notifications/read-all
const markAllAsRead = async (req, res) => {
  try {
    const employee = await getEmployee(req);
    if (!employee)
      return res.status(404).json({ message: "Employee not found" });

    const [updated] = await Notification.update(
      { is_read: true },
      { where: { employee_id: employee.id, is_read: false } },
    );

    return res
      .status(200)
      .json({ message: "All notifications marked as read", updated });
  } catch (error) {
    console.error("Error marking notifications:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/notifications/:id
const deleteNotification = async (req, res) => {
  try {
    if (!isId(req.params.id)) {
      return res.status(400).json({ message: "Invalid notification ID" });
    }
    const employee = await getEmployee(req);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const deleted = await Notification.destroy({
      where: { id: req.params.id, employee_id: employee.id },
    });
    if (!deleted) {
      return res.status(404).json({ message: "Notification not found" });
    }

    return res.status(200).json({ message: "Notification deleted" });
  } catch (error) {
    console.error("Error deleting notification:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = { getNotifications, markAsRead, markAllAsRead, deleteNotification };
