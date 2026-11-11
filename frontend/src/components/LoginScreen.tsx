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
      onLoginSuccess("CLIENT", "Jean Dupont");
    } else if (role === "MECHANIC") {
      onLoginSuccess("MECHANIC", "Mamadou Koné");
    } else {
      onLoginSuccess("ADMIN", "Directeur ROVIA (Admin)");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Top Bar */}
      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-bold transition mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à l&apos;accueil</span>
        </button>

        <h1 className="text-2xl font-black text-slate-900">Connexion ROVIA</h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">Accédez à votre espace sécurisé selon votre rôle.</p>
      </div>

      {/* Role Selection Tabs */}
      <div className="my-auto py-4">
        <div className="grid grid-cols-3 gap-1.5 bg-slate-200/80 p-1.5 rounded-2xl mb-6">
          <button
            onClick={() => setActiveTab("CLIENT")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition ${
              activeTab === "CLIENT"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Client</span>
          </button>

          <button
            onClick={() => setActiveTab("MECHANIC")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition ${
              activeTab === "MECHANIC"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Mécanicien</span>
          </button>

          <button
            onClick={() => setActiveTab("ADMIN")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition ${
              activeTab === "ADMIN"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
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
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm font-medium"
              />
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mot de passe</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white font-black text-sm rounded-2xl shadow-yango-elevated transition flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>Se connecter en tant que {activeTab}</span>
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="mt-8 pt-6 border-t border-slate-200">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 text-center">
            🚀 Démo Instantanée (Accès 1 clic)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleQuickLogin("CLIENT")}
              className="p-3 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-2xl text-left shadow-sm transition"
            >
              <div className="flex items-center gap-1 text-rose-600 font-bold text-xs">
                <User className="w-3.5 h-3.5" />
                <span>Client</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Page type Yango</p>
            </button>

            <button
              onClick={() => handleQuickLogin("MECHANIC")}
              className="p-3 bg-white hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-2xl text-left shadow-sm transition"
            >
              <div className="flex items-center gap-1 text-slate-900 font-bold text-xs">
                <Wrench className="w-3.5 h-3.5" />
                <span>Mécanicien</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Statut &amp; validation</p>
            </button>

            <button
              onClick={() => handleQuickLogin("ADMIN")}
              className="p-3 bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-2xl text-left shadow-sm transition"
            >
              <div className="flex items-center gap-1 text-indigo-600 font-bold text-xs">
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Approbation &amp; audit</p>
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center pb-4 pt-4 border-t border-slate-200">
        <p className="text-xs text-slate-500 font-medium">
          Vous n&apos;avez pas encore de compte ?{" "}
          <button onClick={onGoToRegister} className="text-rose-600 font-bold hover:underline">
            S&apos;inscrire
          </button>
        </p>
      </div>
    </div>
  );
}
