# Gestion de Projets — Complete Setup & Launch Guide / Guide Complet d'Installation et de Démarrage

> **Languages / Langues :**
> - [🇬🇧 English Version](#-english-setup-guide)
> - [🇫🇷 Version Française](#-guide-dinstallation-en-français)

---

# 🇬🇧 English Setup Guide

## Table of Contents
1. [Architecture & Ports Overview](#1-architecture--ports-overview)
2. [Prerequisites (What You Must Install)](#2-prerequisites-what-you-must-install)
3. [Before Sharing This Project (Handoff Checklist)](#3-before-sharing-this-project-handoff-checklist)
4. [Step 1 — PostgreSQL Database Setup](#4-step-1--postgresql-database-setup)
5. [Step 2 — Backend Setup (Node.js + Express + Sequelize)](#5-step-2--backend-setup-nodejs--express--sequelize)
6. [Step 3 — Frontend Setup (React + Vite)](#6-step-3--frontend-setup-react--vite)
7. [Step 4 — Optional AI Recommender Service (Python + FastAPI + Ollama)](#7-step-4--optional-ai-recommender-service-python--fastapi--ollama)
8. [Step 5 — How to Start the Website](#8-step-5--how-to-start-the-website)
9. [Default Seeded Accounts & App URLs](#9-default-seeded-accounts--app-urls)
10. [Troubleshooting Common Issues](#10-troubleshooting-common-issues)

---

## 1. Architecture & Ports Overview

| Component | Folder | Technology | Port | Required? |
|---|---|---|---|---|
| **Frontend** | `frontend/` | React 19 + React Router + Vite | `5173` | **Yes** |
| **Backend API** | `backend/` | Node.js + Express 5 + Sequelize | `3000` | **Yes** |
| **Database** | *(system service)* | PostgreSQL | `5432` | **Yes** |
| **AI Service** | `AI/` | Python + FastAPI + Uvicorn + Pandas | `8000` | Optional (for "Suggérer par IA") |
| **Local LLM** | *(system service)* | Ollama (`qwen2.5:3b`) | `11434` | Optional (falls back to keyword matching) |

**How traffic flows:**
- Your browser opens **http://localhost:5173**.
- Vite's dev server (`frontend/vite.config.js`) automatically proxies all `/api/*` and `/uploads/*` requests to **http://localhost:3000** (the Express backend).
- The Express backend connects to **PostgreSQL** on port **5432** and (only when the Project Manager clicks *"Suggérer par IA"*) forwards `/api/recommend/*` calls to **http://127.0.0.1:8000**.

---

## 2. Prerequisites (What You Must Install)

Install the following tools on the target machine before starting:

1. **Node.js (v18+ or v20+ LTS)** — includes `npm`
   - Download: https://nodejs.org
   - Verify in terminal:
     ```bash
     node --version
     npm --version
     ```
2. **PostgreSQL (v14–v17)** — includes `psql` and pgAdmin
   - Download: https://www.postgresql.org/download/
   - During installation on Windows, remember the password you set for the `postgres` superuser and keep the default port `5432`.
3. **Python (v3.10–v3.13 recommended)** *(Optional — only needed if you want to run the AI employee recommender)*
   - Download: https://www.python.org/downloads/
   - On Windows installer, check **"Add python.exe to PATH"**.
   - Verify:
     ```bash
     python --version
     ```
4. **Ollama** *(Optional — enhances AI skill extraction using a local LLM)*
   - Download: https://ollama.com

---

## 3. Before Sharing This Project (Handoff Checklist)

If you are zipping or pushing this project to send to someone else, **do NOT include** machine-specific dependencies or private files:

- Delete or exclude `backend/node_modules/` and `frontend/node_modules/` *(the recipient will run `npm install`)*
- Delete or exclude `AI/venv/` *(virtual environments contain hardcoded absolute Python paths from your PC)*
- Do **not** share your personal `.env` secrets (`backend/.env`, `AI/.env`) if moving to a shared/public environment—let the recipient create their own `.env` files using the templates below
- Optionally clear `backend/uploads/profile_pictures/*` if you do not want test photos bundled

---

## 4. Step 1 — PostgreSQL Database Setup

1. Make sure the **PostgreSQL** service is running on port `5432`:
   - **Windows:** Open *Services* (`services.msc`) and verify `postgresql-x64-...` is **Running**.
   - **macOS (Homebrew):** `brew services start postgresql@16`
   - **Linux:** `sudo systemctl start postgresql`
2. Create an empty database named `gestion_projet`:
   - **Using `psql` (command line):**
     ```bash
     psql -U postgres
     ```
     Inside `psql`, run:
     ```sql
     CREATE DATABASE gestion_projet;
     \q
     ```
   - **Or using pgAdmin:** Right-click **Databases** → **Create** → **Database...** → name it `gestion_projet` → **Save**.

---

## 5. Step 2 — Backend Setup (Node.js + Express + Sequelize)

Open a terminal in the project root (`GestionProjets/`) and move into `backend/`:

```bash
cd backend
```

### 5.1 Install Node.js dependencies

```bash
npm install
```

*(If Windows PowerShell blocks `npm` with `npm.ps1 cannot be loaded`, run `cmd /c "npm install"` or run `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` once in PowerShell.)*

### 5.2 Create `backend/.env`

Create a file named `.env` inside the `backend/` folder (`backend/.env`) with the following contents, replacing `YOUR_POSTGRES_PASSWORD` and `YOUR_RANDOM_SECRET` with your own values:

```dotenv
# PostgreSQL database configuration (Required)
DB_NAME=gestion_projet
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD
DB_HOST=localhost
DB_PORT=5432

# JWT authentication configuration (Required)
JWT_SECRET=replace_this_with_a_long_random_secret_string
JWT_EXPIRES_IN=1h

# Server & CORS configuration (Optional - shown with defaults)
PORT=3000
FRONTEND_URL=http://localhost:5173

# AI service integration (Optional - shown with defaults)
AI_SERVICE_URL=http://127.0.0.1:8000
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:3b
OLLAMA_TIMEOUT_MS=60000
```

> [!IMPORTANT]
> Never commit `.env` files to Git. `JWT_SECRET` **must** be set; otherwise login and token generation will fail.

### 5.3 Run Database Migrations

This creates all 8 PostgreSQL tables (`users`, `employees`, `projects`, `tasks`, `notifications`, `skills`, `employee_skills`, `task_skills`) with their foreign keys, enums, and constraints:

```bash
npm run migration:run
```

### 5.4 Run Database Seeders (Test Accounts & Sample Data)

This populates:
- **1 Admin** (`admin@example.com`)
- **1 Project Manager** (`chef@example.com`)
- **8 Employees** (e.g., `ahmed.trabelsi@example.com`)
- **15 Skills** & **35 Employee Skills**
- **5 Sample Projects**, **10 Sample Tasks**, and **10 Notifications**

Run:

```bash
npm run seed:run
```

*(Optional — if you ever want to wipe and reset the database from scratch:)*
```bash
npm run seed:undo:all
npm run migration:undo
# To undo ALL migrations:
npx sequelize-cli db:migrate:undo:all --config src/config/database-cli.js --migrations-path src/migrations
```

---

## 6. Step 3 — Frontend Setup (React + Vite)

Open a terminal in `frontend/`:

```bash
cd frontend
npm install
```

No `.env` file is required for the frontend in local development because `frontend/vite.config.js` automatically proxies `/api` and `/uploads` to `http://localhost:3000`.

*(Optional production build test:)*
```bash
npm run build
npm run preview
```

---

## 7. Step 4 — Optional AI Recommender Service (Python + FastAPI + Ollama)

> [!NOTE]
> **The website works completely without the AI service.** All authentication, Admin, Project Manager, and Employee features work normally if `AI/` is not running. Only the optional *"Suggérer par IA"* button inside the task modal uses port `8000`.

### 7.1 Create a fresh Python virtual environment

Open a terminal in `AI/`. If an old `venv/` folder already exists from another computer, delete it first:

**Windows (PowerShell):**
```powershell
cd AI
if (Test-Path venv) { Remove-Item -Recurse -Force venv }
python -m venv venv
.\venv\Scripts\python.exe -m pip install --upgrade pip
.\venv\Scripts\python.exe -m pip install fastapi uvicorn ollama pandas sqlalchemy psycopg2-binary python-dotenv
```

**macOS / Linux:**
```bash
cd AI
rm -rf venv
python3 -m venv venv
./venv/bin/python -m pip install --upgrade pip
./venv/bin/python -m pip install fastapi uvicorn ollama pandas sqlalchemy psycopg2-binary python-dotenv
```

### 7.2 Create `AI/.env`

Copy `AI/.env.example` to `AI/.env` and replace `USER`, `PASSWORD`, and `DBNAME`:

```dotenv
DATABASE_URL=postgresql+psycopg2://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/gestion_projet
```

> **Tip:** If your PostgreSQL password contains special characters (such as `@`, `#`, `/`, `:`), URL-encode them (for example `@` becomes `%40`).

### 7.3 Optional: Install Ollama & `qwen2.5:3b`

```bash
ollama pull qwen2.5:3b
ollama serve
```

If Ollama is not running, the AI service still works by falling back to keyword and alias matching (`"llm_used": false`).

---

## 8. Step 5 — How to Start the Website

To run the full application locally, keep **2 required terminals** (and up to 2 optional AI terminals) running at the same time:

### Terminal 1 — Backend API (Required, port `3000`)
```bash
cd GestionProjets/backend
node src/server.js
```
Expected output:
```text
Database connected! ✅
Server running on port 3000 ✅
```
*(For auto-reload during development, you can use `npm run dev` instead.)*

### Terminal 2 — Frontend Web App (Required, port `5173`)
```bash
cd GestionProjets/frontend
npm run dev
```
*(On Windows PowerShell if `npm.ps1` is restricted, run: `cmd /c "npm run dev"`)*

Expected output:
```text
  VITE v8.4.0  ready in ... ms
  ➜  Local:   http://localhost:5173/
```

### Terminal 3 — AI Service (Optional, port `8000`)
**Windows:**
```powershell
cd GestionProjets\AI
.\venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000
```
**macOS / Linux:**
```bash
cd GestionProjets/AI
./venv/bin/python -m uvicorn api:app --host 127.0.0.1 --port 8000
```
Verify at: **http://127.0.0.1:8000/health** → `{"status":"ok"}` (Swagger docs at **http://127.0.0.1:8000/docs**).

### Terminal 4 — Ollama (Optional, port `11434`)
```bash
ollama serve
```

Now open your browser and go to: **http://localhost:5173/**

---

## 9. Default Seeded Accounts & App URLs

| Role | Login URL | Email | Password | Capabilities |
|---|---|---|---|---|
| **Admin** | http://localhost:5173/admin/login | `admin@example.com` | `Admin123!` | Manage users & statuses, create/delete Project Managers, delete Employees, view all projects & tasks |
| **Project Manager (Chef)** | http://localhost:5173/login | `chef@example.com` | `Chef12345!` | Create/edit/delete Projects & Tasks, Kanban board, Team skills & workload, Statistics, optional AI suggestions |
| **Employee** | http://localhost:5173/login | `ahmed.trabelsi@example.com` | `Employee123!` | View dashboard, calendar & stats, update task status, view projects/team, manage notifications, edit profile & upload photo |

**Other seeded Employee emails** (all use password `Employee123!`):
- `sarra.benali@example.com` (Frontend Developer)
- `youssef.mansour@example.com` (Software Tester)
- `mariem.gharbi@example.com` (Database Developer)
- `amine.jaziri@example.com` (DevOps Engineer)
- `nour.bouazizi@example.com` (UI/UX Designer)
- `omar.khelifi@example.com` (Full Stack Developer)
- `ines.saidi@example.com` (Business Analyst)

New employees can also register themselves at **http://localhost:5173/register**.

---

## 10. Troubleshooting Common Issues

- **`502 Bad Gateway` when logging in or calling `/api/...`:**
  - The frontend on port `5173` is running, but the Express backend on port `3000` is stopped. Start `node src/server.js` in `backend/`.
- **`Database connection failed` when starting the backend:**
  - PostgreSQL is not running on port `5432`, the `gestion_projet` database has not been created yet, or `DB_USER` / `DB_PASSWORD` in `backend/.env` does not match your PostgreSQL credentials.
- **`npm.ps1 cannot be loaded because running scripts is disabled on this system` (Windows PowerShell):**
  - Either use `cmd /c "npm run dev"` / `cmd /c "npm install"`, or run `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` once in PowerShell.
- **`AI/venv` fails with `did not find executable at ...`:**
  - Delete the copied `AI/venv` folder and create a fresh one using `python -m venv venv`, then reinstall the Python packages.
- **Clicking *"Suggérer par IA"* returns `AI service unavailable` (`503`):**
  - The optional Python AI service on port `8000` is not running. Start Terminal 3 above, or simply select the employee manually from the dropdown—task creation and assignment work normally without it.

---
---

# 🇫🇷 Guide d'Installation en Français

## Table des matières
1. [Architecture générale & Ports](#1-architecture-générale--ports)
2. [Prérequis (Logiciels à installer)](#2-prérequis-logiciels-à-installer)
3. [Avant de partager le projet (Liste de vérification)](#3-avant-de-partager-le-projet-liste-de-vérification)
4. [Étape 1 — Configuration de la base PostgreSQL](#4-étape-1--configuration-de-la-base-postgresql)
5. [Étape 2 — Installation du Backend (Node.js + Express + Sequelize)](#5-étape-2--installation-du-backend-nodejs--express--sequelize)
6. [Étape 3 — Installation du Frontend (React + Vite)](#6-étape-3--installation-du-frontend-react--vite)
7. [Étape 4 — Service IA optionnel (Python + FastAPI + Ollama)](#7-étape-4--service-ia-optionnel-python--fastapi--ollama)
8. [Étape 5 — Démarrer le site complet](#8-étape-5--démarrer-le-site-complet)
9. [Comptes de test par défaut & URLs](#9-comptes-de-test-par-défaut--urls)
10. [Dépannage des erreurs fréquentes](#10-dépannage-des-erreurs-fréquentes)

---

## 1. Architecture générale & Ports

| Composant | Dossier | Technologie | Port | Obligatoire ? |
|---|---|---|---|---|
| **Frontend** | `frontend/` | React 19 + React Router + Vite | `5173` | **Oui** |
| **API Backend** | `backend/` | Node.js + Express 5 + Sequelize | `3000` | **Oui** |
| **Base de données** | *(service système)* | PostgreSQL | `5432` | **Oui** |
| **Service IA** | `AI/` | Python + FastAPI + Uvicorn + Pandas | `8000` | Optionnel (pour « Suggérer par IA ») |
| **LLM Local** | *(service système)* | Ollama (`qwen2.5:3b`) | `11434` | Optionnel (repli par mots-clés si absent) |

**Fonctionnement réseau :**
- Le navigateur ouvre **http://localhost:5173**.
- Le serveur Vite (`frontend/vite.config.js`) redirige automatiquement toutes les requêtes `/api/*` et `/uploads/*` vers **http://localhost:3000** (le backend Express).
- Le backend communique avec **PostgreSQL** (`5432`) et, uniquement lorsque le chef de projet clique sur *« Suggérer par IA »*, transmet `/api/recommend/*` vers **http://127.0.0.1:8000**.

---

## 2. Prérequis (Logiciels à installer)

La personne qui reçoit le projet doit installer :

1. **Node.js (v18+ ou v20+ LTS)** — inclut `npm`
   - Téléchargement : https://nodejs.org
   - Vérification :
     ```bash
     node --version
     npm --version
     ```
2. **PostgreSQL (v14 à v17)** — inclut `psql` et pgAdmin
   - Téléchargement : https://www.postgresql.org/download/
   - Pendant l'installation sur Windows, notez le mot de passe défini pour l'utilisateur `postgres` et conservez le port `5432`.
3. **Python (v3.10 à v3.13 recommandée)** *(Optionnel — uniquement pour le service de recommandation IA)*
   - Téléchargement : https://www.python.org/downloads/
   - Sous Windows, cochez bien **« Add python.exe to PATH »**.
   - Vérification :
     ```bash
     python --version
     ```
4. **Ollama** *(Optionnel — améliore l'extraction de compétences par IA)*
   - Téléchargement : https://ollama.com

---

## 3. Avant de partager le projet (Liste de vérification)

Si vous compressez le dossier en `.zip` ou le partagez via Git, **n'incluez pas** les dépendances propres à votre ordinateur ni vos secrets :

- Supprimez ou excluez `backend/node_modules/` et `frontend/node_modules/` *(le destinataire fera `npm install`)*
- Supprimez ou excluez `AI/venv/` *(un environnement virtuel Python contient des chemins absolus liés à votre PC)*
- Ne partagez pas vos fichiers `.env` personnels (`backend/.env`, `AI/.env`) sur un dépôt public — utilisez les modèles fournis ci-dessous
- Nettoyez si besoin `backend/uploads/profile_pictures/*` pour ne pas transférer de photos de test

---

## 4. Étape 1 — Configuration de la base PostgreSQL

1. Vérifiez que le service **PostgreSQL** est démarré sur le port `5432` :
   - **Windows :** Ouvrez *Services* (`services.msc`) et vérifiez que `postgresql-x64-...` est **En cours d'exécution**.
   - **macOS (Homebrew) :** `brew services start postgresql@16`
   - **Linux :** `sudo systemctl start postgresql`
2. Créez une base de données vide nommée `gestion_projet` :
   - **Via `psql` (ligne de commande) :**
     ```bash
     psql -U postgres
     ```
     Puis exécutez :
     ```sql
     CREATE DATABASE gestion_projet;
     \q
     ```
   - **Ou via pgAdmin :** Clic droit sur **Databases** → **Create** → **Database...** → nommez-la `gestion_projet` → **Save**.

---

## 5. Étape 2 — Installation du Backend (Node.js + Express + Sequelize)

Ouvrez un terminal dans le dossier `backend/` :

```bash
cd backend
```

### 5.1 Installer les dépendances Node.js

```bash
npm install
```

*(Si PowerShell bloque `npm` avec l'erreur `npm.ps1 cannot be loaded`, utilisez `cmd /c "npm install"` ou exécutez une seule fois `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` dans PowerShell.)*

### 5.2 Créer le fichier `backend/.env`

Créez un fichier `.env` dans le dossier `backend/` (`backend/.env`) avec le contenu suivant en remplaçant `VOTRE_MOT_DE_PASSE_POSTGRES` et `VOTRE_CLE_SECRETE_JWT` :

```dotenv
# Configuration PostgreSQL (Obligatoire)
DB_NAME=gestion_projet
DB_USER=postgres
DB_PASSWORD=VOTRE_MOT_DE_PASSE_POSTGRES
DB_HOST=localhost
DB_PORT=5432

# Configuration JWT (Obligatoire)
JWT_SECRET=remplacez_ceci_par_une_longue_chaine_aleatoire_secrete
JWT_EXPIRES_IN=1h

# Serveur & CORS (Optionnel - valeurs par défaut affichées)
PORT=3000
FRONTEND_URL=http://localhost:5173

# Service IA (Optionnel - valeurs par défaut affichées)
AI_SERVICE_URL=http://127.0.0.1:8000
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:3b
OLLAMA_TIMEOUT_MS=60000
```

> [!IMPORTANT]
> Ne publiez jamais les fichiers `.env` sur Git. `JWT_SECRET` est **indispensable** pour la connexion et la création de comptes.

### 5.3 Exécuter les migrations (création des tables)

Cette commande crée les 8 tables PostgreSQL (`users`, `employees`, `projects`, `tasks`, `notifications`, `skills`, `employee_skills`, `task_skills`) :

```bash
npm run migration:run
```

### 5.4 Exécuter les seeders (données et comptes initiaux)

Cette commande insère automatiquement :
- **1 Administrateur** (`admin@example.com`)
- **1 Chef de projet** (`chef@example.com`)
- **8 Employés** (ex. `ahmed.trabelsi@example.com`)
- **15 Compétences** et **35 compétences d'employés**
- **5 Projets**, **10 Tâches** et **10 Notifications**

Exécutez :

```bash
npm run seed:run
```

*(Optionnel — pour réinitialiser complètement la base en cas de besoin :)*
```bash
npm run seed:undo:all
npx sequelize-cli db:migrate:undo:all --config src/config/database-cli.js --migrations-path src/migrations
```

---

## 6. Étape 3 — Installation du Frontend (React + Vite)

Ouvrez un terminal dans `frontend/` :

```bash
cd frontend
npm install
```

Aucun fichier `.env` n'est nécessaire pour le frontend en local : `frontend/vite.config.js` redirige déjà `/api` et `/uploads` vers `http://localhost:3000`.

*(Optionnel — tester le build de production :)*
```bash
npm run build
npm run preview
```

---

## 7. Étape 4 — Service IA optionnel (Python + FastAPI + Ollama)

> [!NOTE]
> **Le site fonctionne intégralement sans le service IA.** L'authentification et tous les tableaux de bord (Admin, Chef, Employé) fonctionnent normalement sans démarrer `AI/`. Seul le bouton optionnel *« Suggérer par IA »* dans la création/modification de tâche utilise le port `8000`.

### 7.1 Créer un environnement virtuel Python propre

Placez-vous dans `AI/`. Si un ancien dossier `venv/` provenant d'une autre machine est présent, supprimez-le d'abord :

**Windows (PowerShell) :**
```powershell
cd AI
if (Test-Path venv) { Remove-Item -Recurse -Force venv }
python -m venv venv
.\venv\Scripts\python.exe -m pip install --upgrade pip
.\venv\Scripts\python.exe -m pip install fastapi uvicorn ollama pandas sqlalchemy psycopg2-binary python-dotenv
```

**macOS / Linux :**
```bash
cd AI
rm -rf venv
python3 -m venv venv
./venv/bin/python -m pip install --upgrade pip
./venv/bin/python -m pip install fastapi uvicorn ollama pandas sqlalchemy psycopg2-binary python-dotenv
```

### 7.2 Créer `AI/.env`

Copiez `AI/.env.example` vers `AI/.env` et renseignez votre mot de passe PostgreSQL :

```dotenv
DATABASE_URL=postgresql+psycopg2://postgres:VOTRE_MOT_DE_PASSE_POSTGRES@localhost:5432/gestion_projet
```

> **Astuce :** Si votre mot de passe contient des caractères spéciaux (`@`, `#`, `/`, `:`), encodez-les en URL (par exemple `@` devient `%40`).

### 7.3 Optionnel : Installer Ollama & le modèle `qwen2.5:3b`

```bash
ollama pull qwen2.5:3b
ollama serve
```

Sans Ollama, le service IA reste fonctionnel grâce au repli par mots-clés (`"llm_used": false`).

---

## 8. Étape 5 — Démarrer le site complet

Pour lancer toute l'application en local, ouvrez **2 terminaux obligatoires** (et jusqu'à 2 terminaux optionnels pour l'IA) en parallèle :

### Terminal 1 — Backend Express (Obligatoire, port `3000`)
```bash
cd GestionProjets/backend
node src/server.js
```
Résultat attendu :
```text
Database connected! ✅
Server running on port 3000 ✅
```
*(En développement, vous pouvez aussi lancer `npm run dev` avec nodemon.)*

### Terminal 2 — Frontend React/Vite (Obligatoire, port `5173`)
```bash
cd GestionProjets/frontend
npm run dev
```
*(Sous Windows PowerShell si `npm.ps1` est bloqué : `cmd /c "npm run dev"`)*

Résultat attendu :
```text
  VITE v8.4.0  ready in ... ms
  ➜  Local:   http://localhost:5173/
```

### Terminal 3 — Service IA FastAPI (Optionnel, port `8000`)
**Windows :**
```powershell
cd GestionProjets\AI
.\venv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000
```
**macOS / Linux :**
```bash
cd GestionProjets/AI
./venv/bin/python -m uvicorn api:app --host 127.0.0.1 --port 8000
```
Vérification : **http://127.0.0.1:8000/health** → `{"status":"ok"}` (documentation interactive : **http://127.0.0.1:8000/docs**).

### Terminal 4 — Ollama (Optionnel, port `11434`)
```bash
ollama serve
```

Ouvrez ensuite votre navigateur sur : **http://localhost:5173/**

---

## 9. Comptes de test par défaut & URLs

| Rôle | Page de connexion | E-mail | Mot de passe | Fonctionnalités |
|---|---|---|---|---|
| **Admin** | http://localhost:5173/admin/login | `admin@example.com` | `Admin123!` | Gérer utilisateurs/statuts, créer/supprimer des chefs de projet, supprimer des employés, consulter projets et tâches |
| **Chef de projet** | http://localhost:5173/login | `chef@example.com` | `Chef12345!` | Créer/modifier/supprimer projets et tâches, vue Kanban, équipe & compétences, statistiques, suggestions IA optionnelles |
| **Employé** | http://localhost:5173/login | `ahmed.trabelsi@example.com` | `Employee123!` | Tableau de bord, calendrier & stats, changer l'état des tâches, voir projets/équipe, gérer notifications, modifier profil & photo |

**Autres comptes employés initialisés** (mot de passe commun : `Employee123!`) :
- `sarra.benali@example.com` (Frontend Developer)
- `youssef.mansour@example.com` (Software Tester)
- `mariem.gharbi@example.com` (Database Developer)
- `amine.jaziri@example.com` (DevOps Engineer)
- `nour.bouazizi@example.com` (UI/UX Designer)
- `omar.khelifi@example.com` (Full Stack Developer)
- `ines.saidi@example.com` (Business Analyst)

De nouveaux employés peuvent également créer un compte sur **http://localhost:5173/register**.

---

## 10. Dépannage des erreurs fréquentes

- **Erreur `502 Bad Gateway` lors de la connexion ou d'un appel `/api/...` :**
  - Le frontend (`5173`) tourne, mais le backend (`3000`) est arrêté. Démarrez `node src/server.js` dans `backend/`.
- **`Database connection failed` au démarrage du backend :**
  - PostgreSQL n'est pas démarré sur le port `5432`, la base `gestion_projet` n'a pas été créée, ou `DB_USER` / `DB_PASSWORD` dans `backend/.env` sont incorrects.
- **`npm.ps1 cannot be loaded` dans PowerShell (Windows) :**
  - Utilisez `cmd /c "npm run dev"` / `cmd /c "npm install"`, ou exécutez une fois `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`.
- **`AI/venv` introuvable (`did not find executable at ...`) :**
  - Supprimez le dossier `AI/venv` copié depuis un autre PC, recréez-le avec `python -m venv venv`, puis réinstallez les paquets Python.
- **Le bouton *« Suggérer par IA »* affiche `AI service unavailable` (`503`) :**
  - Le microservice Python (`8000`) n'est pas lancé. Démarrez le Terminal 3 si vous souhaitez utiliser l'IA, ou sélectionnez simplement l'employé manuellement dans la liste déroulante.
