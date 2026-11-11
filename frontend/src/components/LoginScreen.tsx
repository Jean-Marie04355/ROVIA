"use client";

import { useState } from "react";
import { User, Wrench, Shield, Lock, Phone, ArrowLeft, LogIn, CheckCircle2 } from "lucide-react";

interface LoginScreenProps {
  onBack: () => void;
  onLoginSuccess: (role: "CLIENT" | "MECHANIC" | "ADMIN", name: string) => void;
  onGoToRegister: () => void;
}

export default function LoginScreen({ onBack, onLoginSuccess, onGoToRegister }: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<"CLIENT" | "MECHANIC" | "ADMIN">("CLIENT");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === "CLIENT") {
      onLoginSuccess("CLIENT", "Jean Dupont");
    } else if (activeTab === "MECHANIC") {
      onLoginSuccess("MECHANIC", "Mamadou Koné");
    } else {
      onLoginSuccess("ADMIN", "Super Administrateur");
    }
  };

  const handleQuickLogin = (role: "CLIENT" | "MECHANIC" | "ADMIN") => {
    if (role === "CLIENT") {
      onLoginSuccess("CLIENT", "Jean Dupont (Client)");
    } else if (role === "MECHANIC") {
      onLoginSuccess("MECHANIC", "Mamadou Koné (Mécanicien)");
    } else {
      onLoginSuccess("ADMIN", "Directeur ROVIA (Admin)");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B131E] flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Top Bar */}
      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à l&apos;accueil</span>
        </button>

        <h1 className="text-2xl font-black text-white">Connexion ROVIA</h1>
        <p className="text-xs text-slate-400 mt-1">Accédez à votre espace sécurisé selon votre rôle.</p>
      </div>

      {/* Role Selection Tabs */}
      <div className="my-auto py-4">
        <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 mb-6">
          <button
            onClick={() => setActiveTab("CLIENT")}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition ${
              activeTab === "CLIENT"
                ? "bg-cyan-500 text-slate-950 shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Client</span>
          </button>

          <button
            onClick={() => setActiveTab("MECHANIC")}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition ${
              activeTab === "MECHANIC"
                ? "bg-rovia-orange text-slate-950 shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Mécanicien</span>
          </button>

          <button
            onClick={() => setActiveTab("ADMIN")}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition ${
              activeTab === "ADMIN"
                ? "bg-indigo-500 text-white shadow-md"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Standard Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {activeTab === "CLIENT" ? "Téléphone ou Email" : activeTab === "MECHANIC" ? "Téléphone pro ou Email" : "Identifiant Administrateur"}
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  activeTab === "CLIENT"
                    ? "+225 07 00 00 00"
                    : activeTab === "MECHANIC"
                    ? "contact@atelier.com"
                    : "admin@rovia.local"
                }
                className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Mot de passe</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
          </div>

          <button
            type="submit"
            className={`w-full py-3 rounded-xl font-bold text-sm shadow-lg transition flex items-center justify-center gap-2 ${
              activeTab === "CLIENT"
                ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/20"
                : activeTab === "MECHANIC"
                ? "bg-rovia-orange hover:bg-orange-400 text-slate-950 shadow-rovia-orange/20"
                : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20"
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>Se connecter en tant que {activeTab}</span>
          </button>
        </form>

        {/* Quick Demo Access (Test all 3 roles instantly) */}
        <div className="mt-8 pt-6 border-t border-slate-800">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 text-center">
            🚀 Accès Démo Rapide (1 clic)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleQuickLogin("CLIENT")}
              className="p-2.5 bg-slate-900 hover:bg-cyan-950/60 border border-slate-800 hover:border-cyan-500/50 rounded-xl text-left transition"
            >
              <div className="flex items-center gap-1.5 text-cyan-400 font-bold text-xs">
                <User className="w-3.5 h-3.5" />
                <span>Client</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">Demander dépannage</p>
            </button>

            <button
              onClick={() => handleQuickLogin("MECHANIC")}
              className="p-2.5 bg-slate-900 hover:bg-orange-950/60 border border-slate-800 hover:border-rovia-orange/50 rounded-xl text-left transition"
            >
              <div className="flex items-center gap-1.5 text-rovia-orange font-bold text-xs">
                <Wrench className="w-3.5 h-3.5" />
                <span>Mécanicien</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">Statut &amp; Missions</p>
            </button>

            <button
              onClick={() => handleQuickLogin("ADMIN")}
              className="p-2.5 bg-slate-900 hover:bg-indigo-950/60 border border-slate-800 hover:border-indigo-500/50 rounded-xl text-left transition"
            >
              <div className="flex items-center gap-1.5 text-indigo-400 font-bold text-xs">
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">Validation &amp; Audit</p>
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center pb-2 pt-4 border-t border-slate-800/80">
        <p className="text-xs text-slate-400">
          Vous n&apos;avez pas encore de compte ?{" "}
          <button onClick={onGoToRegister} className="text-cyan-400 font-bold hover:underline">
            S&apos;inscrire
          </button>
        </p>
      </div>
    </div>
  );
}
