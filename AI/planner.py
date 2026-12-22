"""Project-level AI task planner & employee recommendation engine."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any, Dict, List

from agent import (
    ask,
    extract_requirements_with_status,
    get_skills,
    is_ollama_available,
    normalize_text,
)
from recommend_employees import _load_state, compute_recommendations_from_reqs

VALID_PRIORITIES = ("low", "medium", "high", "urgent")

DOMAIN_BLUEPRINTS = [
    {
        "id": "ecommerce",
        "keywords": [
            "e-commerce", "ecommerce", "vente", "boutique",
            "panier", "commande", "paiement", "produit",
        ],
        "tasks": [
            {
                "title": "Maquettage UI/UX du tunnel d'achat",
                "description": "Concevoir les écrans catalogue, fiche produit et tunnel de commande responsive.",
                "priority": "high",
                "requirements": {"UI/UX Design": 4, "HTML/CSS": 3},
                "rationale": "Assure une expérience fluide dès la phase de conception.",
            },
            {
                "title": "Interface React du panier et des filtres",
                "description": "Développer les composants React interactifs, filtres multicritères et gestion du panier.",
                "priority": "high",
                "requirements": {"React": 4, "JavaScript": 4, "HTML/CSS": 3},
                "rationale": "Cœur de l'expérience front-end pour les clients.",
            },
            {
                "title": "API REST commandes, stock et paiement",
                "description": "Implémenter les endpoints Node.js/Express sécurisés avec persistance PostgreSQL.",
                "priority": "urgent",
                "requirements": {"Node.js": 4, "Express.js": 3, "REST API": 4, "PostgreSQL": 3},
                "rationale": "Garantit la fiabilité des transactions et des stocks.",
            },
            {
                "title": "Tests E2E et validation du parcours commande",
                "description": "Rédiger les tests automatisés sur les paiements, erreurs et cas limites.",
                "priority": "medium",
                "requirements": {"Testing": 4, "REST API": 2, "SQL": 2},
                "rationale": "Sécurise la mise en production du tunnel de vente.",
            },
            {
                "title": "Conteneurisation Docker et pipeline de déploiement",
                "description": "Configurer les conteneurs Docker et l'intégration continue via Git.",
                "priority": "medium",
                "requirements": {"Docker": 4, "Git": 3},
                "rationale": "Standardise les livraisons sur les environnements.",
            },
        ],
    },
    {
        "id": "mobile",
        "keywords": ["mobile", "ios", "android", "application", "app", "push", "client"],
        "tasks": [
            {
                "title": "Parcours utilisateurs et spécifications mobiles",
                "description": "Définir les cas d'usage prioritaires, user stories et règles métier de l'application.",
                "priority": "high",
                "requirements": {"Business Analysis": 4, "REST API": 2},
                "rationale": "Aligne les fonctionnalités clés avant le développement.",
            },
            {
                "title": "Design system et écrans UI/UX mobile",
                "description": "Créer les wireframes, composants visuels et prototypes interactifs mobile-first.",
                "priority": "high",
                "requirements": {"UI/UX Design": 4, "HTML/CSS": 3},
                "rationale": "Optimise l'ergonomie tactile et la cohérence visuelle.",
            },
            {
                "title": "API REST synchronisation et notifications",
                "description": "Développer les endpoints Node.js/Express pour les données temps réel et alertes.",
                "priority": "urgent",
                "requirements": {"Node.js": 4, "Express.js": 3, "REST API": 4, "PostgreSQL": 3},
                "rationale": "Alimente l'application mobile de manière performante.",
            },
            {
                "title": "Suite de tests API et scénarios mobiles",
                "description": "Valider les endpoints, la gestion hors-ligne et les cas d'erreur critiques.",
                "priority": "medium",
                "requirements": {"Testing": 4, "REST API": 3},
                "rationale": "Réduit les régressions sur les différentes versions.",
            },
            {
                "title": "Vues web compagnon et tableau de suivi React",
                "description": "Réaliser l'interface d'administration React reliée aux flux de l'application.",
                "priority": "low",
                "requirements": {"React": 3, "JavaScript": 3, "Git": 3},
                "rationale": "Facilite la supervision côté équipe.",
            },
        ],
    },
    {
        "id": "database",
        "keywords": [
            "base de donnees", "database", "migration", "sql",
            "postgresql", "index", "schema", "donnees",
        ],
        "tasks": [
            {
                "title": "Cartographie des données et plan de migration",
                "description": "Auditer les tables existantes, règles métier et dépendances avant bascule.",
                "priority": "high",
                "requirements": {"Business Analysis": 4, "SQL": 3},
                "rationale": "Évite toute perte ou incohérence durant la migration.",
            },
            {
                "title": "Modélisation PostgreSQL et scripts de migration",
                "description": "Concevoir le nouveau schéma relationnel, indexation et scripts SQL optimisés.",
                "priority": "urgent",
                "requirements": {"PostgreSQL": 4, "SQL": 4, "Sequelize": 3},
                "rationale": "Fondation critique pour la performance des requêtes.",
            },
            {
                "title": "Scripts Python de contrôle et nettoyage ETL",
                "description": "Automatiser l'extraction, la vérification d'intégrité et la reprise sur erreur.",
                "priority": "high",
                "requirements": {"Python": 2, "SQL": 4, "PostgreSQL": 3},
                "rationale": "Fiabilise la transformation des volumes existants.",
            },
            {
                "title": "Tests d'intégrité et benchmarking post-migration",
                "description": "Exécuter les jeux de tests comparatifs et mesurer les temps de réponse.",
                "priority": "high",
                "requirements": {"Testing": 4, "SQL": 3},
                "rationale": "Valide les gains de performance et l'absence de régression.",
            },
            {
                "title": "Sauvegarde automatisée et conteneur de staging",
                "description": "Préparer l'environnement Docker isolé pour répéter la bascule sans risque.",
                "priority": "medium",
                "requirements": {"Docker": 4, "Git": 3},
                "rationale": "Permet une répétition complète avant la mise en production.",
            },
        ],
    },
    {
        "id": "web",
        "keywords": ["site web", "refonte", "site", "web", "design", "performance", "frontend", "css", "seo"],
        "tasks": [
            {
                "title": "Audit UX/UI et nouvelle architecture d'information",
                "description": "Repenser l'arborescence, la hiérarchie visuelle et le prototype graphique.",
                "priority": "high",
                "requirements": {"UI/UX Design": 5, "HTML/CSS": 3},
                "rationale": "Clarifie la navigation et modernise l'image du site.",
            },
            {
                "title": "Intégration React et composants accessibles",
                "description": "Développer les pages modulaires React avec respect des standards HTML/CSS.",
                "priority": "high",
                "requirements": {"React": 4, "JavaScript": 4, "HTML/CSS": 4},
                "rationale": "Améliore la vitesse d'affichage et l'accessibilité.",
            },
            {
                "title": "Optimisation des assets et pipeline CI/CD",
                "description": "Mettre en place le build automatisé Docker et le déploiement continu via Git.",
                "priority": "medium",
                "requirements": {"Docker": 4, "Git": 4},
                "rationale": "Accélère les mises en ligne et la stabilité.",
            },
            {
                "title": "Tests cross-browser et audit Lighthouse",
                "description": "Vérifier le responsive, les performances et les parcours critiques.",
                "priority": "medium",
                "requirements": {"Testing": 4, "REST API": 2},
                "rationale": "Garantit un rendu homogène sur tous les écrans.",
            },
        ],
    },
    {
        "id": "hr_admin",
        "keywords": ["employe", "employes", "rh", "gestion", "utilisateur", "portail", "dashboard", "admin"],
        "tasks": [
            {
                "title": "Recueil des besoins et matrice des rôles",
                "description": "Formaliser les processus métier, permissions et indicateurs de suivi.",
                "priority": "high",
                "requirements": {"Business Analysis": 4, "SQL": 3},
                "rationale": "Cadre les droits d'accès et les règles de gestion.",
            },
            {
                "title": "Endpoints API gestion des profils et droits",
                "description": "Implémenter les routes REST Node.js/Express avec validation et modèles Sequelize.",
                "priority": "urgent",
                "requirements": {"Node.js": 4, "Express.js": 4, "REST API": 4, "Sequelize": 3},
                "rationale": "Centralise les opérations métier de façon sécurisée.",
            },
            {
                "title": "Tableaux de bord et annuaire React",
                "description": "Créer les vues de recherche, filtres et fiches détaillées en React/CSS.",
                "priority": "high",
                "requirements": {"React": 4, "JavaScript": 4, "HTML/CSS": 3},
                "rationale": "Offre une prise en main rapide aux équipes.",
            },
            {
                "title": "Tests fonctionnels des permissions et workflows",
                "description": "Tester les scénarios d'authentification, création, modification et suppression.",
                "priority": "medium",
                "requirements": {"Testing": 4, "REST API": 2},
                "rationale": "Prévient les failles d'autorisation.",
            },
            {
                "title": "Optimisation des requêtes et index PostgreSQL",
                "description": "Structurer les jointures et index pour garder des temps de réponse rapides.",
                "priority": "medium",
                "requirements": {"PostgreSQL": 4, "SQL": 4},
                "rationale": "Assure la fluidité même avec un grand volume de données.",
            },
        ],
    },
]


def _fallback_tasks(project_name: str) -> List[Dict[str, Any]]:
    return [
        {
            "title": f"Cadrage fonctionnel — {project_name}",
            "description": f"Analyser les besoins métier, découper les lots fonctionnels et rédiger les critères d'acceptation pour « {project_name} ».",
            "priority": "high",
            "requirements": {"Business Analysis": 4, "SQL": 2},
            "rationale": "Clarifie le périmètre et les priorités dès le lancement.",
        },
        {
            "title": f"Maquettes UI/UX et parcours — {project_name}",
            "description": f"Concevoir les maquettes ergonomiques et l'interface utilisateur HTML/CSS pour « {project_name} ».",
            "priority": "medium",
            "requirements": {"UI/UX Design": 4, "HTML/CSS": 3},
            "rationale": "Valide l'expérience utilisateur avant l'intégration.",
        },
        {
            "title": f"Architecture API et base de données — {project_name}",
            "description": f"Développer les services REST Node.js/Express et le modèle de données PostgreSQL pour « {project_name} ».",
            "priority": "urgent",
            "requirements": {"Node.js": 4, "Express.js": 3, "REST API": 4, "PostgreSQL": 3},
            "rationale": "Met en place le socle technique et la persistance.",
        },
        {
            "title": f"Développement front-end React — {project_name}",
            "description": f"Intégrer les écrans React connectés aux API REST pour « {project_name} ».",
            "priority": "high",
            "requirements": {"React": 4, "JavaScript": 4, "HTML/CSS": 3},
            "rationale": "Livre les interfaces interactives aux utilisateurs.",
        },
        {
            "title": f"Tests automatisés et recette — {project_name}",
            "description": f"Écrire les tests d'intégration, vérifier la qualité logicielle et valider les cas limites de « {project_name} ».",
            "priority": "medium",
            "requirements": {"Testing": 4, "REST API": 2},
            "rationale": "Garantit la fiabilité avant la mise en production.",
        },
        {
            "title": f"Conteneurisation Docker et livraison — {project_name}",
            "description": f"Préparer l'environnement Docker, le versionnement Git et le déploiement de « {project_name} ».",
            "priority": "low",
            "requirements": {"Docker": 4, "Git": 4},
            "rationale": "Automatise la livraison et la reproductibilité.",
        },
    ]


def _sanitize_requirements(reqs: Any, known_skills: List[str]) -> Dict[str, int]:
    by_lower = {s.lower(): s for s in known_skills}
    out: Dict[str, int] = {}
    if isinstance(reqs, dict):
        for k, v in reqs.items():
            match = by_lower.get(str(k).strip().lower())
            if match:
                try:
                    lvl = int(v)
                except (TypeError, ValueError):
                    lvl = 3
                out[match] = min(5, max(1, lvl))
    if not out and known_skills:
        out[known_skills[0]] = 3
    return out


def _interpolate_date(start_str: str | None, end_str: str | None, index: int, total: int) -> str:
    try:
        start = datetime.strptime(str(start_str), "%Y-%m-%d").replace(tzinfo=timezone.utc)
        end = datetime.strptime(str(end_str), "%Y-%m-%d").replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        return str(end_str or start_str or datetime.now(timezone.utc).strftime("%Y-%m-%d"))

    if end <= start:
        return str(end_str)
    fraction = (index + 1) / (total + 1)
    ts = start.timestamp() + (end.timestamp() - start.timestamp()) * fraction
    iso = datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d")
    if iso < str(start_str):
        return str(start_str)
    if iso > str(end_str):
        return str(end_str)
    return iso


def _generate_with_llm(
    project: Dict[str, Any],
    existing_titles: set[str],
    known_skills: List[str],
    target_count: int,
) -> List[Dict[str, Any]]:
    prompt = (
        "Tu es un chef de projet technique. Propose exactement "
        f"{target_count} tâches distinctes en français pour ce projet.\n"
        f"Projet: {project.get('name', '')}\n"
        f"Description: {project.get('description') or ''}\n"
        f"Tâches existantes à ne PAS répéter: {sorted(existing_titles)}\n"
        f"Compétences autorisées uniquement: {known_skills}\n"
        "Réponds UNIQUEMENT en JSON valide sous la forme:\n"
        '{"tasks": [{"title": "...", "description": "...", '
        '"priority": "low|medium|high|urgent", '
        '"requirements": {"Skill": 3}, "rationale": "..."}]}'
    )
    raw = json.loads(ask(prompt, as_json=True))
    items = raw.get("tasks") if isinstance(raw, dict) else None
    if not isinstance(items, list):
        return []
    cleaned = []
    for item in items:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        if not title or normalize_text(title).strip() in existing_titles:
            continue
        prio = str(item.get("priority") or "medium").lower()
        if prio not in VALID_PRIORITIES:
            prio = "medium"
        cleaned.append({
            "title": title[:180],
            "description": str(item.get("description") or "").strip(),
            "priority": prio,
            "requirements": _sanitize_requirements(item.get("requirements"), known_skills),
            "rationale": str(item.get("rationale") or "Proposée par le modèle IA.").strip(),
        })
    return cleaned


def _generate_tasks_for_project(
    project: Dict[str, Any],
    existing_tasks: List[Dict[str, Any]],
    known_skills: List[str],
    min_tasks: int,
    use_llm: bool,
) -> tuple[List[Dict[str, Any]], bool]:
    target_count = max(4, min(10, int(min_tasks or 4)))
    existing_titles = {
        normalize_text(t.get("title") or "").strip() for t in existing_tasks
    }
    proj_name = str(project.get("name") or "Projet")
    proj_desc = str(project.get("description") or "")
    combined_text = f"{proj_name} {proj_desc}"
    norm_proj = normalize_text(combined_text)

    llm_used = False
    pool: List[Dict[str, Any]] = []
    if use_llm:
        try:
            llm_tasks = _generate_with_llm(project, existing_titles, known_skills, target_count)
            if llm_tasks:
                pool.extend(llm_tasks)
                llm_used = True
        except Exception as exc:
            print("LLM project planning fallback:", exc)

    matched_domains = sorted(
        (
            (sum(1 for kw in bp["keywords"] if kw in norm_proj), bp)
            for bp in DOMAIN_BLUEPRINTS
        ),
        key=lambda x: x[0],
        reverse=True,
    )
    for hits, bp in matched_domains:
        if hits > 0:
            pool.extend(bp["tasks"])
    pool.extend(_fallback_tasks(proj_name))

    explicit_reqs, _ = extract_requirements_with_status(
        combined_text, known_skills, use_llm=False
    )
    chosen: List[Dict[str, Any]] = []
    chosen_titles: set[str] = set()

    for tpl in pool:
        if len(chosen) >= target_count:
            break
        norm_title = normalize_text(tpl["title"]).strip()
        if norm_title in existing_titles or norm_title in chosen_titles:
            continue
        chosen_titles.add(norm_title)
        merged_reqs = dict(tpl["requirements"])
        if len(merged_reqs) < 4 and explicit_reqs:
            first_skill, first_lvl = next(iter(explicit_reqs.items()))
            merged_reqs.setdefault(first_skill, first_lvl)
        requirements = _sanitize_requirements(merged_reqs, known_skills)
        chosen.append({
            "key": f"{project['id']}-ai-{len(chosen) + 1}",
            "project_id": project["id"],
            "title": tpl["title"],
            "description": tpl["description"],
            "priority": tpl["priority"] if tpl["priority"] in VALID_PRIORITIES else "medium",
            "due_date": _interpolate_date(
                project.get("start_date"),
                project.get("end_date"),
                len(chosen),
                target_count,
            ),
            "requirements": requirements,
            "rationale": tpl["rationale"],
        })

    extra_idx = 1
    while len(chosen) < target_count:
        title = f"Lot {extra_idx} — {proj_name}"
        extra_idx += 1
        chosen.append({
            "key": f"{project['id']}-ai-extra-{len(chosen) + 1}",
            "project_id": project["id"],
            "title": title,
            "description": f"Exécution et vérification du lot complémentaire pour {proj_name}.",
            "priority": "medium",
            "due_date": _interpolate_date(
                project.get("start_date"),
                project.get("end_date"),
                len(chosen),
                target_count,
            ),
            "requirements": _sanitize_requirements(
                explicit_reqs or {"JavaScript": 3, "Testing": 3},
                known_skills,
            ),
            "rationale": "Garantit la couverture complète du projet (minimum 4 tâches).",
        })

    return chosen, llm_used


def plan_projects(
    projects: List[Dict[str, Any]],
    tasks: List[Dict[str, Any]],
    min_tasks: int = 4,
    balance_workload: bool = True,
) -> Dict[str, Any]:
    """Build project task suggestions + ranked employee recommendations using live DB state."""
    known_skills = get_skills()
    state = _load_state()
    ollama_up = is_ollama_available()
    any_llm_used = False

    project_plans = []
    for project in projects:
        proj_id = project.get("id")
        existing_tasks = [t for t in tasks if str(t.get("project_id")) == str(proj_id)]
        raw_suggested, llm_used = _generate_tasks_for_project(
            project,
            existing_tasks,
            known_skills,
            min_tasks,
            use_llm=ollama_up,
        )
        any_llm_used = any_llm_used or llm_used

        batch_load: Dict[str, int] = {}
        suggested_tasks = []
        for task in raw_suggested:
            recs = compute_recommendations_from_reqs(
                task["requirements"],
                top_n=4,
                extra_load=batch_load if balance_workload else None,
                state=state,
            )
            best = recs[0] if recs else None
            if balance_workload and best:
                eid = str(best["employee_id"])
                batch_load[eid] = batch_load.get(eid, 0) + 1
            suggested_tasks.append({
                **task,
                "best_employee": best,
                "recommendations": recs,
            })

        evaluated_existing = []
        for et in existing_tasks:
            text = f"{et.get('title') or ''} {et.get('description') or ''}".strip()
            detected, _ = extract_requirements_with_status(
                text, known_skills, use_llm=False
            )
            effective_reqs = detected or _sanitize_requirements(
                {"JavaScript": 3, "REST API": 2},
                known_skills,
            )
            recs = compute_recommendations_from_reqs(
                effective_reqs,
                top_n=4,
                extra_load=None,
                state=state,
            )
            evaluated_existing.append({
                **et,
                "requirements": effective_reqs,
                "best_employee": recs[0] if recs else None,
                "recommendations": recs,
            })

        project_plans.append({
            "project": project,
            "suggested_tasks": suggested_tasks,
            "existing_tasks": evaluated_existing,
        })

    return {
        "source": "ai-service",
        "llm_used": any_llm_used,
        "ollama_available": ollama_up,
        "known_skills": known_skills,
        "project_plans": project_plans,
    }
