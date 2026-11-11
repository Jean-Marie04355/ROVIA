# ROVIA

Monorepo pour le projet **ROVIA** contenant deux applications Next.js indépendantes avec TypeScript :
- **`backend`** : API Next.js avec base de données SQLite gérée via Prisma ORM.
- **`frontend`** : Interface utilisateur Next.js avec Tailwind CSS.

---

## 📁 Architecture du projet

```text
ROVIA/
├── backend/                  # API Next.js & Base de données
│   ├── prisma/
│   │   └── schema.prisma     # Schéma SQLite Prisma
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   ├── health/   # Route de vérification de statut
│   │   │   │   └── users/    # Exemple de routes API CRUD
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx      # Dashboard statut backend
│   │   └── lib/
│   │       └── prisma.ts     # Client Prisma singleton
│   ├── .env
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                 # Client Web Next.js
│   ├── src/
│   │   └── app/
│   │       ├── layout.tsx
│   │       ├── page.tsx      # Page d'accueil / Interface utilisateur
│   │       └── globals.css
│   ├── package.json
│   ├── tailwind.config.ts
│   └── tsconfig.json
│
└── package.json              # Configuration racine Monorepo
```

---

## 🚀 Démarrage rapide

### 1. Installation des dépendances

À la racine du projet ou dans chaque dossier :

```bash
# Pour le backend
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init

# Pour le frontend
cd ../frontend
npm install
```

### 2. Lancement des serveurs de développement

- **Frontend** (port 3000) :
  ```bash
  cd frontend
  npm run dev
  ```
  Accessible sur : [http://localhost:3000](http://localhost:3000)

- **Backend** (port 3001) :
  ```bash
  cd backend
  npm run dev
  ```
  Accessible sur : [http://localhost:3001](http://localhost:3001)
  API Health : [http://localhost:3001/api/health](http://localhost:3001/api/health)
