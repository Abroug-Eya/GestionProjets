
"use strict";

module.exports = {
  async up(queryInterface) {
    const [projects] = await queryInterface.sequelize.query(
      "SELECT id, name FROM projects"
    );

    const [employees] = await queryInterface.sequelize.query(
      "SELECT e.id, u.email FROM employees e JOIN users u ON u.id = e.user_id"
    );

    const [existingTasks] = await queryInterface.sequelize.query(
      "SELECT title FROM tasks"
    );

    const projectByName = Object.fromEntries(
      projects.map((p) => [p.name, p.id])
    );

    const empByEmail = Object.fromEntries(
      employees.map((e) => [e.email, e.id])
    );

    const existingTitles = new Set(
      existingTasks.map((t) => t.title)
    );

    const now = new Date();

    const seedTasks = [
      {
        title: "API REST d'authentification et rôles",
        description:
          "Concevoir et sécuriser les endpoints JWT et la gestion des rôles avec Node.js et Express.",
        status: "completed",
        priority: "high",
        due_date: "2026-02-20",
        project_id: projectByName["Gestion des employés"],
        assigned_employee_id:
          empByEmail["ahmed.trabelsi@example.com"] ?? null,
      },
      {
        title: "Catalogue produits & panier React",
        description:
          "Développer les composants React du catalogue et du panier client.",
        status: "in_progress",
        priority: "high",
        due_date: "2026-12-18",
        project_id: projectByName["Plateforme e-commerce"],
        assigned_employee_id:
          empByEmail["sarra.benali@example.com"] ?? null,
      },
      {
        title: "API paiement et commandes",
        description:
          "Implémenter les routes REST Node.js pour le tunnel de paiement et le suivi PostgreSQL.",
        status: "in_progress",
        priority: "urgent",
        due_date: "2026-12-10",
        project_id: projectByName["Plateforme e-commerce"],
        assigned_employee_id:
          empByEmail["ahmed.trabelsi@example.com"] ?? null,
      },
      {
        title: "Tests d'intégration du module commandes",
        description:
          "Écrire la suite de tests automatisés et valider les cas limites.",
        status: "pending",
        priority: "medium",
        due_date: "2026-12-26",
        project_id: projectByName["Plateforme e-commerce"],
        assigned_employee_id:
          empByEmail["youssef.mansour@example.com"] ?? null,
      },
      {
        title: "Maquettes UI/UX de l'application mobile",
        description:
          "Créer les wireframes et le prototype interactif pour iOS et Android.",
        status: "in_progress",
        priority: "medium",
        due_date: "2026-12-22",
        project_id: projectByName["Application mobile"],
        assigned_employee_id:
          empByEmail["nour.bouazizi@example.com"] ?? null,
      },
      {
        title: "Architecture API mobile & notifications push",
        description:
          "Préparer les endpoints REST Node.js et la synchronisation temps réel.",
        status: "pending",
        priority: "high",
        due_date: "2027-01-15",
        project_id: projectByName["Application mobile"],
        assigned_employee_id:
          empByEmail["omar.khelifi@example.com"] ?? null,
      },
      {
        title: "Optimisation CSS et accessibilité",
        description:
          "Améliorer le score Lighthouse, le contraste et le responsive HTML/CSS.",
        status: "completed",
        priority: "medium",
        due_date: "2026-08-15",
        project_id: projectByName["Refonte du site web"],
        assigned_employee_id:
          empByEmail["sarra.benali@example.com"] ?? null,
      },
      {
        title: "Pipeline CI/CD de déploiement",
        description:
          "Automatiser les builds et déploiements Docker sur l'environnement de staging.",
        status: "in_progress",
        priority: "low",
        due_date: "2026-10-15",
        project_id: projectByName["Refonte du site web"],
        assigned_employee_id:
          empByEmail["amine.jaziri@example.com"] ?? null,
      },
      {
        title: "Audit des index PostgreSQL",
        description:
          "Analyser les requêtes lentes et optimiser le schéma relationnel.",
        status: "pending",
        priority: "high",
        due_date: "2027-01-20",
        project_id:
          projectByName["Migration de la base de données"],
        assigned_employee_id:
          empByEmail["mariem.gharbi@example.com"] ?? null,
      },
      {
        title: "Spécifications fonctionnelles de migration",
        description:
          "Recenser les règles métier et valider le plan de bascule avec les équipes.",
        status: "pending",
        priority: "medium",
        due_date: "2027-01-12",
        project_id:
          projectByName["Migration de la base de données"],
        assigned_employee_id:
          empByEmail["ines.saidi@example.com"] ?? null,
      },
    ].filter(
      (t) => t.project_id && !existingTitles.has(t.title)
    );

    if (seedTasks.length === 0) {
      console.log("0 new tasks inserted.");
      return;
    }

    const insertedTasks = await queryInterface.bulkInsert(
      "tasks",
      seedTasks.map((t) => ({
        ...t,
        created_at: now,
        updated_at: now,
      })),
      {
        returning: ["id", "title", "assigned_employee_id"],
      }
    );

    const notifs = insertedTasks
      .filter((t) => t.assigned_employee_id)
      .map((t) => ({
        employee_id: t.assigned_employee_id,
        task_id: t.id,
        message: `You have been assigned a new task: ${t.title}`.slice(
          0,
          255
        ),
        type: "TASK_ASSIGNED",
        is_read: false,
        createdAt: now,
        updatedAt: now,
      }));

    if (notifs.length > 0) {
      await queryInterface.bulkInsert("notifications", notifs);
    }

    console.log(
      `${insertedTasks.length} tasks and ${notifs.length} notifications inserted.`
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("notifications", null, {});

    await queryInterface.bulkDelete("tasks", {
      title: [
        "API REST d'authentification et rôles",
        "Catalogue produits & panier React",
        "API paiement et commandes",
        "Tests d'intégration du module commandes",
        "Maquettes UI/UX de l'application mobile",
        "Architecture API mobile & notifications push",
        "Optimisation CSS et accessibilité",
        "Pipeline CI/CD de déploiement",
        "Audit des index PostgreSQL",
        "Spécifications fonctionnelles de migration",
      ],
    });
  },
};
