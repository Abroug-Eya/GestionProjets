# Gestion de Projets

[![CI](https://github.com/Abroug-Eya/GestionProjets/actions/workflows/ci.yml/badge.svg)](https://github.com/Abroug-Eya/GestionProjets/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.10%2B-009688?logo=fastapi&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-qwen2.5%3A3b-000000)

Plateforme complète de gestion de projets et de tâches intégrant des tableaux de bord par rôle (**Administrateur**, **Chef de projet**, **Employé**) ainsi qu'un **assistant IA de planification et de recommandation d'employés** propulsé par FastAPI et Ollama.

> Pour le guide complet d'installation étape par étape (FR / EN) et le dépannage, consultez [HOW_TO_SETUP.md](./HOW_TO_SETUP.md).

---

## Sommaire

- [Fonctionnalités principales](#-fonctionnalités-principales)
- [Architecture](#-architecture)
- [Structure du projet](#-structure-du-projet)
- [Prérequis](#-prérequis)
- [Démarrage rapide](#-démarrage-rapide)
- [API & Moteur IA](#-api--moteur-ia)
- [Mode démo (sans base de données pour l'IA)](#-mode-démo-sans-base-de-données-pour-lia)
- [Sécurité](#-sécurité)

---

## Fonctionnalités principales

### Authentification & Contrôle d'accès (JWT)
- Connexion sécurisée par JWT avec gestion des rôles (`ADMIN`, `PROJECT_MANAGER` / Chef de projet, `EMPLOYEE`).
- Inscription et gestion des profils avec téléversement de photo de profil (`Multer`).

### Espace Administrateur (`/admin/login`, `/admin/dashboard`)
- Supervision globale des utilisateurs, projets et tâches.
- Activation / désactivation des comptes utilisateurs.
- Création et suppression de chefs de projet, et gestion des employés.

### Espace Chef de projet (`/chef`)
- Création, modification et suivi des projets et des tâches.
- Tableau Kanban et vue détaillée des tâches (`/chef/taches`).
- Gestion de l'équipe, des compétences et de la charge de travail (`/chef/equipe`).
- Statistiques d'avancement (`/chef/statistiques`).
- **Planificateur & Recommandation IA** (`/chef/ia`) : génération de plans de tâches par projet et suggestion des meilleurs employés selon leurs compétences et leur disponibilité.

### Espace Employé (`/employee/dashboard`)
- Tableau de bord personnel, calendrier et statistiques d'activité.
- Suivi des projets assignés et mise à jour du statut des tâches.
- Centre de notifications et édition du profil utilisateur.

---

## Architecture

```text
Navigateur (React 19 + Vite, port 5173)
        │   (proxy /api et /uploads)
        ▼
Backend Node.js (Express 5 + Sequelize, port 3000) ──► PostgreSQL (port 5432)
        │   (/api/recommend/*)
        ▼
Service IA Python (FastAPI + Pandas, port 8000)
        │
        ▼
Ollama (port 11434, modèle local : qwen2.5:3b)  [optionnel : repli par mots-clés]
```

Le frontend ne communique jamais directement avec le service Python : toutes les requêtes passent par le backend Express sécurisé par JWT.

---

## Structure du projet

```text
GestionProjets/
├── frontend/          Application SPA React 19 + React Router + Vite
├── backend/           API REST Node.js + Express 5 + Sequelize (modèles, migrations, seeders)
├── AI/                Service IA Python (FastAPI + Ollama + Pandas : extraction, planification, scoring)
├── HOW_TO_SETUP.md    Guide complet d'installation et de dépannage (Français / Anglais)
└── start.bat          Lanceur automatique local sous Windows
```

---

## Prérequis

- **Node.js** 18+ (inclut `npm`)
- **PostgreSQL** 14+
- **Python** 3.10+ *(optionnel, requis uniquement pour le service IA)*
- **[Ollama](https://ollama.com)** avec le modèle `qwen2.5:3b` *(optionnel, améliore l'extraction de compétences)*

---

## Démarrage rapide

### 1. Base de données PostgreSQL

Créez une base de données vide nommée `gestion_projet`.

### 2. Backend

```bash
cd backend
npm install
```

Copiez `backend/.env.example` vers `backend/.env`, renseignez votre mot de passe PostgreSQL et `JWT_SECRET`, puis exécutez les migrations et les données initiales :

```bash
npm run migration:run
npm run seed:run
npm start
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Ouvrez ensuite [http://localhost:5173/](http://localhost:5173/).

### 4. Service IA (Optionnel)

```bash
cd AI
python -m venv venv
# Windows : .\venv\Scripts\python.exe -m pip install -r requirements.txt
# macOS/Linux : ./venv/bin/python -m pip install -r requirements.txt
```

Copiez `AI/.env.example` vers `AI/.env`, configurez `DATABASE_URL` (encodez les caractères spéciaux du mot de passe, par ex. `@` en `%40`), puis démarrez le service :

```bash
python -m uvicorn api:app --host 127.0.0.1 --port 8000
```

Documentation interactive Swagger disponible sur [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

### Lanceur Windows en un clic

Une fois `backend/.env` créé et les migrations/seeders exécutés, double-cliquez sur `start.bat` (ou lancez-le depuis le terminal) pour démarrer PostgreSQL, le backend, le frontend et les services IA/Ollama.

---

## API & Moteur IA

Toutes les routes `/api/recommend/*` nécessitent un jeton JWT (`Authorization: Bearer <token>`) avec le rôle `PROJECT_MANAGER` ou `ADMIN`.

| Méthode | Endpoint | Corps de requête | Description |
|---|---|---|---|
| `POST` | `/api/recommend/analyze` | `{"text": "API REST avec Node.js"}` | Extraction des compétences depuis un texte libre |
| `POST` | `/api/recommend` | `{"requirements": {"Node.js": 3, "SQL": 2}}` | Classement des employés selon les compétences confirmées |
| `POST` | `/api/recommend/plan` | `{"projectId": "all", "minTasks": 4, "balanceWorkload": true}` | Génération de plan de tâches et recommandations par projet |
| `GET` | `/api/recommend/health` | — | État du service IA et d'Ollama |

### Formule de scoring

Pour chaque employé et chaque compétence requise :

```text
ratio = min(niveau_employe / niveau_requis, 1)
skill_score = (0.7 * moyenne(ratio) + 0.3 * min(ratio)) * 100
final_score = max(0, skill_score - 10 * taches_ouvertes)
```

- Le terme `min(ratio)` pénalise les profils auxquels il manque une compétence critique.
- `taches_ouvertes` compte les tâches en statut `pending` ou `in_progress`.
- Les égalités sont départagées par le surplus de maîtrise par rapport au niveau demandé.

---

## Mode démo (sans base de données pour l'IA)

Si `DATABASE_URL` n'est pas défini dans `AI/.env`, le service IA utilise des fichiers CSV synthétiques générés localement :

```bash
cd AI
python generate_dataset.py
python add_workload.py
python validate_dataset.py
python recommend_employees.py
```

`train_supervised.py` est une expérimentation sur des étiquettes **simulées** ; ses métriques ne reflètent pas des performances en production.

---

## Sécurité

Ne publiez jamais les fichiers `.env`, les fichiers téléversés dans `backend/uploads/` ni les scripts utilitaires locaux de réinitialisation de mots de passe. Tous ces éléments sont exclus via `.gitignore`. Utilisez `backend/.env.example` et `AI/.env.example` comme modèles.
