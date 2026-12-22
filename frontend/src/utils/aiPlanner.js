// src/utils/aiPlanner.js
// Client-side AI project task planner & employee recommendation engine.
// Uses the same skill-matching + workload scoring formula as AI/recommend_employees.py
// on top of live data from /api/projects, /api/tasks, and /api/employees.

export const BASE_SKILLS = [
  "JavaScript",
  "Node.js",
  "Express.js",
  "PostgreSQL",
  "React",
  "Python",
  "Git",
  "SQL",
  "Testing",
  "REST API",
  "Sequelize",
  "HTML/CSS",
  "Docker",
  "UI/UX Design",
  "Business Analysis",
];

const SKILL_ALIASES = {
  api: ["REST API"],
  apis: ["REST API"],
  rest: ["REST API"],
  endpoint: ["REST API"],
  endpoints: ["REST API"],
  postgres: ["PostgreSQL"],
  postgresql: ["PostgreSQL"],
  sql: ["SQL", "PostgreSQL"],
  node: ["Node.js"],
  nodejs: ["Node.js"],
  js: ["JavaScript"],
  react: ["React"],
  reactjs: ["React"],
  express: ["Express.js"],
  html: ["HTML/CSS"],
  css: ["HTML/CSS"],
  responsive: ["HTML/CSS"],
  ui: ["UI/UX Design"],
  ux: ["UI/UX Design"],
  "ui/ux": ["UI/UX Design"],
  maquette: ["UI/UX Design"],
  maquettes: ["UI/UX Design"],
  wireframe: ["UI/UX Design"],
  design: ["UI/UX Design"],
  test: ["Testing"],
  tests: ["Testing"],
  qa: ["Testing"],
  recette: ["Testing"],
  docker: ["Docker"],
  "ci/cd": ["Docker", "Git"],
  deploiement: ["Docker"],
  git: ["Git"],
  sequelize: ["Sequelize"],
  orm: ["Sequelize"],
  python: ["Python"],
  analyse: ["Business Analysis"],
  specifications: ["Business Analysis"],
  besoins: ["Business Analysis"],
};

const WORKLOAD_PENALTY = 10;
const BATCH_BALANCE_PENALTY = 5;

const normalizeText = (s = "") =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/**
 * Collect skill names actually held by active employees (falling back to BASE_SKILLS
 * if no employee skills are recorded yet).
 */
export function getKnownSkills(employees = []) {
  const seen = new Map();
  for (const emp of employees) {
    if (emp.status && emp.status !== "active") continue;
    for (const sk of emp.skills || []) {
      if (sk?.name && !seen.has(sk.name.toLowerCase())) {
        seen.set(sk.name.toLowerCase(), sk.name);
      }
    }
  }
  if (seen.size > 0) {
    return Array.from(seen.values());
  }
  return [...BASE_SKILLS];
}

/**
 * Extract skill requirements { [skillName]: level } from free text.
 */
export function extractSkillsFromText(text, knownSkills = BASE_SKILLS) {
  const norm = normalizeText(text);
  if (!norm.trim()) return {};

  const byLower = new Map(knownSkills.map((s) => [s.toLowerCase(), s]));
  let level = 3;
  if (/(senior|expert|complexe|architecture|critique|avance|migration|optimis)/.test(norm)) {
    level = 4;
  } else if (/(junior|simple|basique|initiation)/.test(norm)) {
    level = 2;
  }

  const reqs = {};
  for (const skill of knownSkills) {
    const escaped = normalizeText(skill).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^\\w.])${escaped}([^\\w]|$)`, "i");
    if (re.test(norm)) {
      reqs[skill] = level;
    }
  }

  for (const [alias, candidates] of Object.entries(SKILL_ALIASES)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^\\w.])${escaped}([^\\w]|$)`, "i");
    if (re.test(norm)) {
      for (const cand of candidates) {
        const real = byLower.get(cand.toLowerCase());
        if (real && !reqs[real]) {
          reqs[real] = level;
        }
      }
    }
  }

  return reqs;
}

/**
 * Count open tasks ("Non commencée" / "En cours") per employee ID.
 */
export function countOpenTasksByEmployee(tasks = []) {
  const counts = new Map();
  for (const t of tasks) {
    if (
      t.employeId != null &&
      (t.statut === "Non commencée" || t.statut === "En cours")
    ) {
      counts.set(t.employeId, (counts.get(t.employeId) || 0) + 1);
    }
  }
  return counts;
}

/**
 * Rank active employees for a set of skill requirements using the same scoring
 * logic as AI/recommend_employees.py:
 *   ratio = min(empLevel / requiredLevel, 1)
 *   skill_score = (0.7 * avg(ratio) + 0.3 * min(ratio)) * 100
 *   final_score = max(0, skill_score - 10 * current_tasks)
 */
export function scoreEmployeesForRequirements(
  requirements,
  employees = [],
  openCounts = new Map(),
  extraLoad = new Map(),
) {
  const reqEntries = Object.entries(requirements || {}).filter(
    ([, lvl]) => Number(lvl) >= 1,
  );
  const activeEmployees = employees.filter(
    (e) => !e.status || e.status === "active",
  );

  if (activeEmployees.length === 0) return [];

  const results = activeEmployees.map((emp) => {
    const skillMap = new Map(
      (emp.skills || []).map((s) => [s.name.toLowerCase(), Number(s.level) || 0]),
    );
    const baseTasks = openCounts.get(emp.id) || 0;
    const batchTasks = extraLoad.get(emp.id) || 0;
    const effectiveTasks = baseTasks + batchTasks;

    if (reqEntries.length === 0) {
      const score = Math.max(0, 50 - WORKLOAD_PENALTY * effectiveTasks);
      return {
        employeeId: emp.id,
        name: emp.nom,
        poste: emp.poste || "Collaborateur",
        departement: emp.departement || "",
        email: emp.email,
        skillScore: 50,
        currentTasks: baseTasks,
        projectedTasks: effectiveTasks,
        score,
        surplus: 0,
        matchedSkills: 0,
        totalSkills: 0,
        missing: [],
        strengths: [],
      };
    }

    let total = 0;
    let weakest = 1;
    let surplus = 0;
    let matched = 0;
    const missing = [];
    const strengths = [];

    for (const [skill, reqLvlRaw] of reqEntries) {
      const required = Number(reqLvlRaw);
      const level = skillMap.get(skill.toLowerCase()) || 0;
      const ratio = Math.min(level / required, 1);
      total += ratio;
      weakest = Math.min(weakest, ratio);
      if (level >= required) {
        matched += 1;
        surplus += Math.min(level - required, 2);
        strengths.push(`${skill} (${level}/${required})`);
      } else {
        missing.push(`${skill} (${level}/${required})`);
      }
    }

    const avg = total / reqEntries.length;
    const skillScore = Math.round((0.7 * avg + 0.3 * weakest) * 10000) / 100;
    const finalScore =
      Math.round(
        Math.max(
          0,
          skillScore -
            WORKLOAD_PENALTY * baseTasks -
            BATCH_BALANCE_PENALTY * batchTasks,
        ) * 100,
      ) / 100;

    return {
      employeeId: emp.id,
      name: emp.nom,
      poste: emp.poste || "Collaborateur",
      departement: emp.departement || "",
      email: emp.email,
      skillScore,
      currentTasks: baseTasks,
      projectedTasks: effectiveTasks,
      score: finalScore,
      surplus,
      matchedSkills: matched,
      totalSkills: reqEntries.length,
      missing,
      strengths,
    };
  });

  results.sort(
    (a, b) =>
      b.score - a.score ||
      b.skillScore - a.skillScore ||
      b.surplus - a.surplus ||
      a.projectedTasks - b.projectedTasks ||
      a.name.localeCompare(b.name),
  );
  return results;
}

/**
 * Clamp an evenly spaced date inside [project.debut, project.fin].
 */
function interpolateProjectDate(startStr, endStr, index, total) {
  const start = Date.parse(startStr);
  const end = Date.parse(endStr);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return endStr || startStr || new Date().toISOString().slice(0, 10);
  }
  const fraction = (index + 1) / (total + 1);
  const ts = Math.round(start + (end - start) * fraction);
  const iso = new Date(ts).toISOString().slice(0, 10);
  if (iso < startStr) return startStr;
  if (iso > endStr) return endStr;
  return iso;
}

const DOMAIN_BLUEPRINTS = [
  {
    id: "ecommerce",
    keywords: ["e-commerce", "ecommerce", "vente", "boutique", "panier", "commande", "paiement", "produit"],
    tasks: [
      {
        title: "Maquettage UI/UX du tunnel d'achat",
        description: "Concevoir les écrans catalogue, fiche produit et tunnel de commande responsive.",
        priority: "Haute",
        requirements: { "UI/UX Design": 4, "HTML/CSS": 3 },
        rationale: "Assure une expérience fluide dès la phase de conception.",
      },
      {
        title: "Interface React du panier et des filtres",
        description: "Développer les composants React interactifs, filtres multicritères et gestion du panier.",
        priority: "Haute",
        requirements: { React: 4, JavaScript: 4, "HTML/CSS": 3 },
        rationale: "Cœur de l'expérience front-end pour les clients.",
      },
      {
        title: "API REST commandes, stock et paiement",
        description: "Implémenter les endpoints Node.js/Express sécurisés avec persistance PostgreSQL.",
        priority: "Urgente",
        requirements: { "Node.js": 4, "Express.js": 3, "REST API": 4, PostgreSQL: 3 },
        rationale: "Garantit la fiabilité des transactions et des stocks.",
      },
      {
        title: "Tests E2E et validation du parcours commande",
        description: "Rédiger les tests automatisés sur les paiements, erreurs et cas limites.",
        priority: "Moyenne",
        requirements: { Testing: 4, "REST API": 2, SQL: 2 },
        rationale: "Sécurise la mise en production du tunnel de vente.",
      },
      {
        title: "Conteneurisation Docker et pipeline de déploiement",
        description: "Configurer les conteneurs Docker et l'intégration continue via Git.",
        priority: "Moyenne",
        requirements: { Docker: 4, Git: 3 },
        rationale: "Standardise les livraisons sur les environnements.",
      },
    ],
  },
  {
    id: "mobile",
    keywords: ["mobile", "ios", "android", "application", "app", "push", "client"],
    tasks: [
      {
        title: "Parcours utilisateurs et spécifications mobiles",
        description: "Définir les cas d'usage prioritaires, user stories et règles métier de l'application.",
        priority: "Haute",
        requirements: { "Business Analysis": 4, "REST API": 2 },
        rationale: "Aligne les fonctionnalités clés avant le développement.",
      },
      {
        title: "Design system et écrans UI/UX mobile",
        description: "Créer les wireframes, composants visuels et prototypes interactifs mobile-first.",
        priority: "Haute",
        requirements: { "UI/UX Design": 4, "HTML/CSS": 3 },
        rationale: "Optimise l'ergonomie tactile et la cohérence visuelle.",
      },
      {
        title: "API REST synchronisation et notifications",
        description: "Développer les endpoints Node.js/Express pour les données temps réel et alertes.",
        priority: "Urgente",
        requirements: { "Node.js": 4, "Express.js": 3, "REST API": 4, PostgreSQL: 3 },
        rationale: "Alimente l'application mobile de manière performante.",
      },
      {
        title: "Suite de tests API et scénarios mobiles",
        description: "Valider les endpoints, la gestion hors-ligne et les cas d'erreur critiques.",
        priority: "Moyenne",
        requirements: { Testing: 4, "REST API": 3 },
        rationale: "Réduit les régressions sur les différentes versions.",
      },
      {
        title: "Vues web compagnon et tableau de suivi React",
        description: "Réaliser l'interface d'administration React reliée aux flux de l'application.",
        priority: "Faible",
        requirements: { React: 3, JavaScript: 3, Git: 3 },
        rationale: "Facilite la supervision côté équipe.",
      },
    ],
  },
  {
    id: "database",
    keywords: ["base de donnees", "database", "migration", "sql", "postgresql", "index", "schema", "donnees"],
    tasks: [
      {
        title: "Cartographie des données et plan de migration",
        description: "Auditer les tables existantes, règles métier et dépendances avant bascule.",
        priority: "Haute",
        requirements: { "Business Analysis": 4, SQL: 3 },
        rationale: "Évite toute perte ou incohérence durant la migration.",
      },
      {
        title: "Modélisation PostgreSQL et scripts de migration",
        description: "Concevoir le nouveau schéma relationnel, indexation et scripts SQL optimisés.",
        priority: "Urgente",
        requirements: { PostgreSQL: 4, SQL: 4, Sequelize: 3 },
        rationale: "Fondation critique pour la performance des requêtes.",
      },
      {
        title: "Scripts Python de contrôle et nettoyage ETL",
        description: "Automatiser l'extraction, la vérification d'intégrité et la reprise sur erreur.",
        priority: "Haute",
        requirements: { Python: 2, SQL: 4, PostgreSQL: 3 },
        rationale: "Fiabilise la transformation des volumes existants.",
      },
      {
        title: "Tests d'intégrité et benchmarking post-migration",
        description: "Exécuter les jeux de tests comparatifs et mesurer les temps de réponse.",
        priority: "Haute",
        requirements: { Testing: 4, SQL: 3 },
        rationale: "Valide les gains de performance et l'absence de régression.",
      },
      {
        title: "Sauvegarde automatisée et conteneur de staging",
        description: "Préparer l'environnement Docker isolé pour répéter la bascule sans risque.",
        priority: "Moyenne",
        requirements: { Docker: 4, Git: 3 },
        rationale: "Permet une répétition complète avant la mise en production.",
      },
    ],
  },
  {
    id: "web",
    keywords: ["site web", "refonte", "site", "web", "design", "performance", "frontend", "css", "seo"],
    tasks: [
      {
        title: "Audit UX/UI et nouvelle architecture d'information",
        description: "Repenser l'arborescence, la hiérarchie visuelle et le prototype graphique.",
        priority: "Haute",
        requirements: { "UI/UX Design": 5, "HTML/CSS": 3 },
        rationale: "Clarifie la navigation et modernise l'image du site.",
      },
      {
        title: "Intégration React et composants accessibles",
        description: "Développer les pages modulaires React avec respect des standards HTML/CSS.",
        priority: "Haute",
        requirements: { React: 4, JavaScript: 4, "HTML/CSS": 4 },
        rationale: "Améliore la vitesse d'affichage et l'accessibilité.",
      },
      {
        title: "Optimisation des assets et pipeline CI/CD",
        description: "Mettre en place le build automatisé Docker et le déploiement continu via Git.",
        priority: "Moyenne",
        requirements: { Docker: 4, Git: 4 },
        rationale: "Accélère les mises en ligne et la stabilité.",
      },
      {
        title: "Tests cross-browser et audit Lighthouse",
        description: "Vérifier le responsive, les performances et les parcours critiques.",
        priority: "Moyenne",
        requirements: { Testing: 4, "REST API": 2 },
        rationale: "Garantit un rendu homogène sur tous les écrans.",
      },
    ],
  },
  {
    id: "hr_admin",
    keywords: ["employe", "employes", "rh", "gestion", "utilisateur", "portail", "dashboard", "admin"],
    tasks: [
      {
        title: "Recueil des besoins et matrice des rôles",
        description: "Formaliser les processus métier, permissions et indicateurs de suivi.",
        priority: "Haute",
        requirements: { "Business Analysis": 4, SQL: 3 },
        rationale: "Cadre les droits d'accès et les règles de gestion.",
      },
      {
        title: "Endpoints API gestion des profils et droits",
        description: "Implémenter les routes REST Node.js/Express avec validation et modèles Sequelize.",
        priority: "Urgente",
        requirements: { "Node.js": 4, "Express.js": 4, "REST API": 4, Sequelize: 3 },
        rationale: "Centralise les opérations métier de façon sécurisée.",
      },
      {
        title: "Tableaux de bord et annuaire React",
        description: "Créer les vues de recherche, filtres et fiches détaillées en React/CSS.",
        priority: "Haute",
        requirements: { React: 4, JavaScript: 4, "HTML/CSS": 3 },
        rationale: "Offre une prise en main rapide aux équipes.",
      },
      {
        title: "Tests fonctionnels des permissions et workflows",
        description: "Tester les scénarios d'authentification, création, modification et suppression.",
        priority: "Moyenne",
        requirements: { Testing: 4, "REST API": 2 },
        rationale: "Prévient les failles d'autorisation.",
      },
      {
        title: "Optimisation des requêtes et index PostgreSQL",
        description: "Structurer les jointures et index pour garder des temps de réponse rapides.",
        priority: "Moyenne",
        requirements: { PostgreSQL: 4, SQL: 4 },
        rationale: "Assure la fluidité même avec un grand volume de données.",
      },
    ],
  },
];

function getFallbackTasksForProject(project) {
  const shortName = project.nom;
  return [
    {
      title: `Cadrage fonctionnel — ${shortName}`,
      description: `Analyser les besoins métier, découper les lots fonctionnels et rédiger les critères d'acceptation pour « ${shortName} ».`,
      priority: "Haute",
      requirements: { "Business Analysis": 4, SQL: 2 },
      rationale: "Clarifie le périmètre et les priorités dès le lancement.",
    },
    {
      title: `Maquettes UI/UX et parcours — ${shortName}`,
      description: `Concevoir les maquettes ergonomiques et l'interface utilisateur HTML/CSS pour « ${shortName} ».`,
      priority: "Moyenne",
      requirements: { "UI/UX Design": 4, "HTML/CSS": 3 },
      rationale: "Valide l'expérience utilisateur avant l'intégration.",
    },
    {
      title: `Architecture API et base de données — ${shortName}`,
      description: `Développer les services REST Node.js/Express et le modèle de données PostgreSQL pour « ${shortName} ».`,
      priority: "Urgente",
      requirements: { "Node.js": 4, "Express.js": 3, "REST API": 4, PostgreSQL: 3 },
      rationale: "Met en place le socle technique et la persistance.",
    },
    {
      title: `Développement front-end React — ${shortName}`,
      description: `Intégrer les écrans React connectés aux API REST pour « ${shortName} ».`,
      priority: "Haute",
      requirements: { React: 4, JavaScript: 4, "HTML/CSS": 3 },
      rationale: "Livre les interfaces interactives aux utilisateurs.",
    },
    {
      title: `Tests automatisés et recette — ${shortName}`,
      description: `Écrire les tests d'intégration, vérifier la qualité logicielle et valider les cas limites de « ${shortName} ».`,
      priority: "Moyenne",
      requirements: { Testing: 4, "REST API": 2 },
      rationale: "Garantit la fiabilité avant la mise en production.",
    },
    {
      title: `Conteneurisation Docker et livraison — ${shortName}`,
      description: `Préparer l'environnement Docker, le versionnement Git et le déploiement de « ${shortName} ».`,
      priority: "Faible",
      requirements: { Docker: 4, Git: 4 },
      rationale: "Automatise la livraison et la reproductibilité.",
    },
  ];
}

function sanitizeRequirements(reqs, knownSkills) {
  const byLower = new Map(knownSkills.map((s) => [s.toLowerCase(), s]));
  const out = {};
  for (const [k, v] of Object.entries(reqs || {})) {
    const match = byLower.get(k.toLowerCase());
    if (match) {
      out[match] = Math.min(5, Math.max(1, Number(v) || 3));
    }
  }
  if (Object.keys(out).length === 0 && knownSkills.length > 0) {
    out[knownSkills[0]] = 3;
  }
  return out;
}

/**
 * Generate a minimum of `minTasks` (>= 4) tailored tasks for a single project,
 * avoiding duplicates with existing tasks in that project.
 */
export function generateTasksForProject(
  project,
  existingProjectTasks = [],
  knownSkills = BASE_SKILLS,
  minTasks = 4,
) {
  const targetCount = Math.max(4, Number(minTasks) || 4);
  const existingTitles = new Set(
    existingProjectTasks.map((t) => normalizeText(t.titre).trim()),
  );
  const projectText = normalizeText(`${project.nom} ${project.description || ""}`);

  // Score matching domain blueprints by keyword hits
  const matchedDomains = DOMAIN_BLUEPRINTS.map((bp) => ({
    bp,
    hits: bp.keywords.reduce((acc, kw) => acc + (projectText.includes(kw) ? 1 : 0), 0),
  }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map((x) => x.bp);

  // Extract explicit skills mentioned directly in the project description
  const projectExplicitReqs = extractSkillsFromText(
    `${project.nom} ${project.description || ""}`,
    knownSkills,
  );

  const pool = [];
  for (const bp of matchedDomains) {
    for (const item of bp.tasks) {
      pool.push(item);
    }
  }
  for (const item of getFallbackTasksForProject(project)) {
    pool.push(item);
  }

  const chosen = [];
  const chosenTitles = new Set();

  for (const tpl of pool) {
    if (chosen.length >= targetCount) break;
    const normTitle = normalizeText(tpl.title).trim();
    if (existingTitles.has(normTitle) || chosenTitles.has(normTitle)) continue;

    chosenTitles.add(normTitle);
    const mergedReqs = {
      ...tpl.requirements,
      // Blend at most 1 explicit project skill if relevant and not already present
      ...(Object.keys(tpl.requirements).length < 4
        ? Object.fromEntries(Object.entries(projectExplicitReqs).slice(0, 1))
        : {}),
    };
    const requirements = sanitizeRequirements(mergedReqs, knownSkills);

    chosen.push({
      key: `${project.id}-ai-${chosen.length + 1}`,
      projectId: project.id,
      titre: tpl.title,
      description: tpl.description,
      priorite: tpl.priority,
      dateLimite: interpolateProjectDate(
        project.debut,
        project.fin,
        chosen.length,
        targetCount,
      ),
      requirements,
      rationale: tpl.rationale,
    });
  }

  // Safety net if a project somehow had identical titles to all templates
  let extraIdx = 1;
  while (chosen.length < targetCount) {
    const title = `Lot ${extraIdx} — ${project.nom}`;
    extraIdx += 1;
    chosen.push({
      key: `${project.id}-ai-extra-${chosen.length + 1}`,
      projectId: project.id,
      titre: title,
      description: `Exécution et vérification du lot complémentaire pour ${project.nom}.`,
      priorite: "Moyenne",
      dateLimite: interpolateProjectDate(
        project.debut,
        project.fin,
        chosen.length,
        targetCount,
      ),
      requirements: sanitizeRequirements(
        Object.keys(projectExplicitReqs).length
          ? projectExplicitReqs
          : { JavaScript: 3, Testing: 3 },
        knownSkills,
      ),
      rationale: "Garantit la couverture complète du projet (minimum 4 tâches).",
    });
  }

  return chosen;
}

/**
 * Build the complete AI plan across ALL projects of the chef de projet.
 * Every project receives at least `minTasks` (min 4) generated tasks, and every
 * task (both generated and existing) receives ranked employee recommendations.
 */
export function buildChefAiPlan({
  projects = [],
  tasks = [],
  employees = [],
  minTasks = 4,
  balanceWorkload = true,
}) {
  const knownSkills = getKnownSkills(employees);
  const openCounts = countOpenTasksByEmployee(tasks);

  const projectPlans = projects.map((project) => {
    const existingTasks = tasks.filter((t) => t.projetId === project.id);
    const rawGenerated = generateTasksForProject(
      project,
      existingTasks,
      knownSkills,
      minTasks,
    );
    const projectLoad = new Map();

    const suggestedTasks = rawGenerated.map((task) => {
      const recommendations = scoreEmployeesForRequirements(
        task.requirements,
        employees,
        openCounts,
        balanceWorkload ? projectLoad : new Map(),
      );
      const bestEmployee = recommendations[0] || null;
      if (balanceWorkload && bestEmployee) {
        projectLoad.set(
          bestEmployee.employeeId,
          (projectLoad.get(bestEmployee.employeeId) || 0) + 1,
        );
      }
      return {
        ...task,
        bestEmployee,
        recommendations: recommendations.slice(0, 4),
      };
    });

    const evaluatedExisting = existingTasks.map((t) => {
      const detectedReqs = extractSkillsFromText(
        `${t.titre} ${t.description || ""}`,
        knownSkills,
      );
      const effectiveReqs =
        Object.keys(detectedReqs).length > 0
          ? detectedReqs
          : sanitizeRequirements({ JavaScript: 3, "REST API": 2 }, knownSkills);
      const recommendations = scoreEmployeesForRequirements(
        effectiveReqs,
        employees,
        openCounts,
        new Map(),
      );
      return {
        ...t,
        requirements: effectiveReqs,
        bestEmployee: recommendations[0] || null,
        recommendations: recommendations.slice(0, 4),
      };
    });

    return {
      project,
      suggestedTasks,
      existingTasks: evaluatedExisting,
    };
  });

  return {
    knownSkills,
    projectPlans,
  };
}
