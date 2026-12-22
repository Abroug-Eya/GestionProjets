# Frontend — Gestion de Projets

Interface utilisateur construite avec **React 19**, **React Router 7** et **Vite 8**.

## Scripts disponibles

```bash
npm install     # Installer les dépendances
npm run dev       # Lancer le serveur de développement (http://localhost:5173)
npm run build     # Générer le build de production dans dist/
npm run preview   # Prévisualiser le build de production
npm run lint      # Vérifier le code avec oxlint
```

## Proxy de développement

Le fichier [`vite.config.js`](./vite.config.js) redirige automatiquement les requêtes `/api` et `/uploads` vers le backend Express sur `http://localhost:3000`.
