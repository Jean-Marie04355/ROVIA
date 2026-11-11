"use client";

import { useEffect, useState } from "react";
import { Database, Server, CheckCircle2, AlertCircle, RefreshCw, PlusCircle, Users } from "lucide-react";

interface HealthStatus {
  status: string;
  service: string;
  database: string;
  timestamp: string;
}

interface UserItem {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
}

export default function Home() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

  const fetchHealthAndUsers = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // 1. Check Backend Health
      const healthRes = await fetch(`${apiUrl}/api/health`, { cache: "no-store" });
      if (healthRes.ok) {
        const data = await healthRes.json();
        setHealth(data);
      } else {
        setHealth(null);
      }

      // 2. Fetch Users
      const usersRes = await fetch(`${apiUrl}/api/users`, { cache: "no-store" });
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        if (usersData.success) {
          setUsers(usersData.data);
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Impossible de joindre le backend sur " + apiUrl);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealthAndUsers();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`${apiUrl}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newEmail, name: newName }),
      });
      const data = await res.json();
      if (data.success) {
        setNewEmail("");
        setNewName("");
        await fetchHealthAndUsers();
      } else {
        setErrorMsg(data.error || "Erreur lors de la création.");
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("Erreur réseau lors de la communication avec le backend.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Header */}
      <header className="flex flex-col md:flex-row items-center justify-between pb-8 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="h-4 w-4 rounded-full bg-cyan-400 animate-pulse"></span>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
              ROVIA
            </h1>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Projet Next.js Frontend &amp; Backend avec SQLite
          </p>
        </div>

        <button
          onClick={fetchHealthAndUsers}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-lg border border-slate-700 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Actualiser le statut
        </button>
      </header>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Server className="w-6 h-6 text-cyan-400" />
              <h2 className="text-lg font-semibold text-slate-100">Serveur Backend (Next.js)</h2>
            </div>
            {health ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" /> En ligne (:3001)
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full">
                <AlertCircle className="w-3.5 h-3.5" /> En attente de démarrage
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400 mt-3">
            URL configurée : <code className="text-cyan-300 bg-slate-950 px-2 py-0.5 rounded">{apiUrl}</code>
          </p>
        </div>

        <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Database className="w-6 h-6 text-indigo-400" />
              <h2 className="text-lg font-semibold text-slate-100">Base SQLite &amp; Prisma</h2>
            </div>
            {health?.database.includes("connected") ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" /> Connectée
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 bg-slate-800 text-slate-300 border border-slate-700 rounded-full">
                Prisma SQLite (backend/.env)
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400 mt-3">
            Stockage : <code className="text-indigo-300 bg-slate-950 px-2 py-0.5 rounded">backend/prisma/dev.db</code>
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-200 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg} - Démarrez le backend avec <code className="bg-slate-900 px-1 py-0.5 rounded">cd backend && npm run dev</code></span>
        </div>
      )}

      {/* Interaction Form & Data List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
        {/* Form */}
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-xl shadow-lg h-fit">
          <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2 mb-4">
            <PlusCircle className="w-5 h-5 text-cyan-400" />
            Ajouter un utilisateur SQLite
          </h3>
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Email *</label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="utilisateur@rovia.local"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Nom</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Jean Dupont"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2 px-4 bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-semibold rounded-lg text-sm transition disabled:opacity-50"
            >
              {isSubmitting ? "Enregistrement..." : "Ajouter en base SQLite"}
            </button>
          </form>
        </div>

        {/* Users list */}
        <div className="md:col-span-2 p-6 bg-slate-900 border border-slate-800 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-400" />
              Données en base SQLite ({users.length})
            </h3>
          </div>

          {users.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              Aucun utilisateur enregistré pour le moment.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {users.map((u) => (
                <div key={u.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-200">{u.name || "Sans nom"}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                  <span className="text-xs text-slate-400 bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
