"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import IntroAnimation from "@/components/IntroAnimation";
import Onboarding from "@/components/Onboarding";
import RoleChoice from "@/components/RoleChoice";
import ClientRegister from "@/components/ClientRegister";
import MechanicRegister from "@/components/MechanicRegister";
import LoginScreen from "@/components/LoginScreen";
import { Wrench, User, ShieldCheck, ArrowRight, Shield } from "lucide-react";

type AppView =
  | "portal"
  | "intro"
  | "onboarding"
  | "role_choice"
  | "client_register"
  | "mechanic_register"
  | "login";

export default function RoviaApp() {
  const router = useRouter();
  const [currentView, setCurrentView] = useState<AppView>("portal");

  const handleClientRegisterSuccess = () => {
    router.push("/client");
  };

  const handleMechanicRegisterSuccess = () => {
    router.push("/mechanic");
  };

  const handleLoginSuccess = (role: "CLIENT" | "MECHANIC" | "ADMIN") => {
    if (role === "CLIENT") {
      router.push("/client");
    } else if (role === "MECHANIC") {
      router.push("/mechanic");
    } else {
      router.push("/admin");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col justify-center">
      
      {/* 1. PORTAIL D'ACCUEIL OFFICIEL ROVIA (SÉPARATION DES RÔLES) */}
      {currentView === "portal" && (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-[#101B2A] flex flex-col justify-between p-6 sm:p-10 text-white">
          <header className="flex items-center justify-between max-w-4xl mx-auto w-full pt-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#247BCE] text-white flex items-center justify-center font-black text-sm shadow-lg shadow-blue-500/30">
                RO
              </div>
              <div>
                <h1 className="text-xl font-black tracking-wider leading-none">ROVIA</h1>
                <span className="text-[11px] text-slate-400 font-medium">Assistance Routière Intelligente</span>
              </div>
            </div>

            <button
              onClick={() => setCurrentView("login")}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 active:scale-95 text-white text-xs font-bold rounded-xl transition border border-white/10 cursor-pointer"
            >
              Connexion
            </button>
          </header>

          <main className="max-w-4xl mx-auto w-full my-auto py-10 space-y-8">
            <div className="text-center space-y-3">
              <span className="text-xs font-black uppercase tracking-widest text-[#38BDF8] bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/20">
                Plateforme de Dépannage à la Demande
              </span>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
                Chaque rôle dispose de son <br />
                <span className="bg-gradient-to-r from-[#38BDF8] via-[#247BCE] to-[#F28A38] bg-clip-text text-transparent">
                  espace dédié et indépendant
                </span>
              </h2>
              <p className="text-sm text-slate-400 max-w-lg mx-auto">
                Choisissez votre espace pour accéder à votre interface dédiée.
              </p>
            </div>

            {/* 3 Cartes d'accès séparées par rôle */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* CARTE 1 : ESPACE CLIENT */}
              <div
                onClick={() => router.push("/client")}
                className="p-6 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#247BCE] rounded-3xl transition-all duration-300 cursor-pointer flex flex-col justify-between group shadow-xl hover:-translate-y-1"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-[#38BDF8] flex items-center justify-center border border-blue-500/30">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-blue-400 block mb-1">
                      Automobiliste & Motard
                    </span>
                    <h3 className="text-lg font-black text-white group-hover:text-[#38BDF8] transition">
                      Espace Client
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Carte interactive, détection GPS de la panne, diagnostic transparent garanti et suivi du dépanneur en temps réel.
                    </p>
                  </div>
                </div>

                <div className="pt-6">
                  <span className="w-full py-3 bg-[#247BCE] group-hover:bg-blue-600 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20">
                    <span>Accéder à l&apos;Espace Client</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>

              {/* CARTE 2 : ESPACE MÉCANICIEN PRO */}
              <div
                onClick={() => router.push("/mechanic")}
                className="p-6 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#F28A38] rounded-3xl transition-all duration-300 cursor-pointer flex flex-col justify-between group shadow-xl hover:-translate-y-1"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/20 text-[#F28A38] flex items-center justify-center border border-orange-500/30">
                    <Wrench className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-orange-400 block mb-1">
                      Dépanneur & Atelier Agréé
                    </span>
                    <h3 className="text-lg font-black text-white group-hover:text-[#F28A38] transition">
                      Espace Mécanicien Pro
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Réception des missions en direct, acceptation exclusive, navigation GPS vers le client, devis sur place et encaissement.
                    </p>
                  </div>
                </div>

                <div className="pt-6">
                  <span className="w-full py-3 bg-[#F28A38] group-hover:bg-[#E07A2A] text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20">
                    <span>Accéder à l&apos;Espace Pro</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>

              {/* CARTE 3 : ESPACE ADMIN */}
              <div
                onClick={() => router.push("/admin")}
                className="p-6 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-indigo-400 rounded-3xl transition-all duration-300 cursor-pointer flex flex-col justify-between group shadow-xl hover:-translate-y-1"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 block mb-1">
                      Supervision & Régulation
                    </span>
                    <h3 className="text-lg font-black text-white group-hover:text-indigo-400 transition">
                      Espace Administration
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Validation des pièces justificatives des mécaniciens, fixation des tarifs de diagnostic, commissions et suivi financier.
                    </p>
                  </div>
                </div>

                <div className="pt-6">
                  <span className="w-full py-3 bg-indigo-600 group-hover:bg-indigo-700 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20">
                    <span>Accéder à l&apos;Espace Admin</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>

            </div>
          </main>

          <footer className="text-center text-xs text-slate-500 pt-6 border-t border-white/5 max-w-4xl mx-auto w-full">
            ROVIA Assistance Automobile • Cotonou, Bénin • Architecture multi-rôles sécurisée
          </footer>
        </div>
      )}

      {/* 2. ÉCRAN DE CONNEXION */}
      {currentView === "login" && (
        <LoginScreen
          onBack={() => setCurrentView("portal")}
          onLoginSuccess={handleLoginSuccess}
          onGoToRegister={() => setCurrentView("role_choice")}
        />
      )}

      {/* 3. CHOIX DU RÔLE LORS DE L'INSCRIPTION */}
      {currentView === "role_choice" && (
        <RoleChoice
          onSelectClient={() => setCurrentView("client_register")}
          onSelectMechanic={() => setCurrentView("mechanic_register")}
          onGoToLogin={() => setCurrentView("login")}
        />
      )}

      {/* 4. INSCRIPTION CLIENT */}
      {currentView === "client_register" && (
        <ClientRegister
          onBack={() => setCurrentView("role_choice")}
          onSuccess={handleClientRegisterSuccess}
          onGoToLogin={() => setCurrentView("login")}
        />
      )}

      {/* 5. INSCRIPTION MÉCANICIEN */}
      {currentView === "mechanic_register" && (
        <MechanicRegister
          onBack={() => setCurrentView("role_choice")}
          onSuccess={handleMechanicRegisterSuccess}
          onGoToLogin={() => setCurrentView("login")}
        />
      )}

    </div>
  );
}
