# ROVIA - Backend (Next.js & SQLite)

Backend Next.js avec App Router, TypeScript et base de données SQLite propulsée par Prisma ORM.

## Configuration & Démarrage

```bash
# 1. Installer les dépendances
npm install

# 2. Générer le client Prisma et créer la base de données SQLite
npx prisma generate
npx prisma migrate dev --name init

# 3. Démarrer le serveur de développement (port 3001)
npm run dev
```

## Points d'accès (API)
- `GET http://localhost:3001/api/health` : État de santé de l'API et de la connexion SQLite
- `GET http://localhost:3001/api/users` : Récupération de tous les utilisateurs
- `POST http://localhost:3001/api/users` : Création d'un utilisateur
