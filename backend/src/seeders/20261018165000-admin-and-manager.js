"use strict";

const bcrypt = require("bcrypt");

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const accounts = [
      {
        full_name: "Admin Principal",
        email: "admin@example.com",
        passwordHash: await bcrypt.hash("Admin123!", 10),
        role: "ADMIN",
      },
      {
        full_name: "Chef de Projet",
        email: "chef@example.com",
        passwordHash: await bcrypt.hash("Chef12345!", 10),
        role: "PROJECT_MANAGER",
      },
    ];

    const [existingUsers] = await queryInterface.sequelize.query(
      "SELECT email FROM users WHERE email IN (:emails)",
      { replacements: { emails: accounts.map((a) => a.email) } },
    );

    const existing = new Set(existingUsers.map((u) => u.email.toLowerCase()));
    const missing = accounts
      .filter((a) => !existing.has(a.email.toLowerCase()))
      .map((a) => ({
        full_name: a.full_name,
        email: a.email,
        password: a.passwordHash,
        role: a.role,
        status: "active",
        created_at: now,
        updated_at: now,
      }));

    if (missing.length > 0) {
      await queryInterface.bulkInsert("users", missing);
    }

    console.log(`${missing.length} admin/manager account(s) seeded.`);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("users", {
      email: ["admin@example.com", "chef@example.com"],
    });
  },
};
