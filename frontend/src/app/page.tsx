"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoleChoice from "@/components/RoleChoice";
import ClientRegister from "@/components/ClientRegister";
import MechanicRegister from "@/components/MechanicRegister";
import LoginScreen from "@/components/LoginScreen";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";
import { Wrench, User, ArrowRight, Shield, LogOut } from "lucide-react";

type AppView =
  | "portal"
  | "role_choice"
  | "client_register"
  | "mechanic_register"
  | "login";

export default function RoviaApp() {
  const router = useRouter();
  const [currentView, setCurrentView] = useState<AppView>("portal");
  const [loginRole, setLoginRole] = useState<"CLIENT" | "MECHANIC" | "ADMIN">("CLIENT");
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);

  useEffect(() => {
    fetchCurrentUser().then((user) => {
      if (user) setCurrentUser(user);
    });

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const loginParam = params.get("login")?.toUpperCase();
      const registerParam = params.get("register")?.toUpperCase();

      if (loginParam === "CLIENT" || loginParam === "MECHANIC" || loginParam === "ADMIN") {
        setLoginRole(loginParam);
        setCurrentView("login");
      } else if (registerParam === "CLIENT") {
        setCurrentView("client_register");
      } else if (registerParam === "MECHANIC") {
        setCurrentView("mechanic_register");
      }
    }
  }, []);

  const openSpace = (targetRole: "CLIENT" | "MECHANIC" | "ADMIN") => {
    if (currentUser && currentUser.role === targetRole) {
      if (targetRole === "CLIENT") router.push("/client");
      else if (targetRole === "MECHANIC") router.push("/mechanic");
      else router.push("/admin");
      return;
    }
    setLoginRole(targetRole);
    setCurrentView("login");
  };

  const handleClientRegisterSuccess = (user: AuthenticatedUser) => {
    setCurrentUser(user);
    router.push("/client");
  };

  const handleMechanicRegisterSuccess = (user: AuthenticatedUser) => {
    setCurrentUser(user);
    router.push("/mechanic");
  };

  const handleLoginSuccess = (role: "CLIENT" | "MECHANIC" | "ADMIN", user: AuthenticatedUser) => {
    setCurrentUser(user);
    if (role === "CLIENT") {
      router.push("/client");
    } else if (role === "MECHANIC") {
      router.push("/mechanic");
    } else {
      router.push("/admin");
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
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

            <div className="flex items-center gap-2">
              {currentUser ? (
                <>
                  <button
                    onClick={() => openSpace(currentUser.role)}
                    className="px-4 py-2 bg-[#247BCE] hover:bg-blue-600 active:scale-95 text-white text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Mon espace ({currentUser.firstName})
                  </button>
                  <button
                    onClick={handleLogout}
                    title="Se déconnecter"
                    className="p-2 bg-white/10 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 rounded-xl transition border border-white/10 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setCurrentView("role_choice")}
                    className="px-4 py-2 bg-white/5 hover:bg-white/15 active:scale-95 text-slate-200 text-xs font-bold rounded-xl transition border border-white/10 cursor-pointer"
                  >
                    S&apos;inscrire
                  </button>
                  <button
                    onClick={() => {
                      setLoginRole("CLIENT");
                      setCurrentView("login");
                    }}
                    className="px-4 py-2 bg-[#247BCE] hover:bg-blue-600 active:scale-95 text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer"
                  >
                    Connexion
                  </button>
                </>
              )}
            </div>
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
                Connectez-vous avec votre numéro de téléphone ou créez votre compte pour accéder à votre espace.
              </p>
            </div>

            {/* 3 Cartes d'accès séparées par rôle */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* CARTE 1 : ESPACE CLIENT */}
              <div
                onClick={() => openSpace("CLIENT")}
                className="p-6 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#247BCE] rounded-3xl transition-all duration-300 cursor-pointer flex flex-col justify-between group shadow-xl hover:-translate-y-1"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-[#38BDF8] flex items-center justify-center border border-blue-500/30">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-blue-400 block mb-1">
                      Automobiliste &amp; Motard
                    </span>
                    <h3 className="text-lg font-black text-white group-hover:text-[#38BDF8] transition">
                      Espace Client
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Carte interactive, détection GPS de la panne, diagnostic transparent garanti et suivi du dépanneur en temps réel.
                    </p>
                  </div>
                </div>

                <div className="pt-6 space-y-2">
                  <span className="w-full py-3 bg-[#247BCE] group-hover:bg-blue-600 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20">
                    <span>{currentUser?.role === "CLIENT" ? "Ouvrir l'Espace Client" : "Connexion Client"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                  {currentUser?.role !== "CLIENT" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentView("client_register");
                      }}
                      className="w-full py-1.5 text-[11px] font-bold text-blue-300 hover:text-white transition cursor-pointer"
                    >
                      Nouveau client ? Créer un compte
                    </button>
                  )}
                </div>
              </div>

              {/* CARTE 2 : ESPACE MÉCANICIEN PRO */}
              <div
                onClick={() => openSpace("MECHANIC")}
                className="p-6 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#F28A38] rounded-3xl transition-all duration-300 cursor-pointer flex flex-col justify-between group shadow-xl hover:-translate-y-1"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/20 text-[#F28A38] flex items-center justify-center border border-orange-500/30">
                    <Wrench className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-orange-400 block mb-1">
                      Dépanneur &amp; Atelier Agréé
                    </span>
                    <h3 className="text-lg font-black text-white group-hover:text-[#F28A38] transition">
                      Espace Mécanicien Pro
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Réception des missions en direct, acceptation exclusive, navigation GPS vers le client et encaissement du diagnostic.
                    </p>
                  </div>
                </div>

                <div className="pt-6 space-y-2">
                  <span className="w-full py-3 bg-[#F28A38] group-hover:bg-[#E07A2A] text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20">
                    <span>{currentUser?.role === "MECHANIC" ? "Ouvrir l'Espace Pro" : "Connexion Pro"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                  {currentUser?.role !== "MECHANIC" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentView("mechanic_register");
                      }}
                      className="w-full py-1.5 text-[11px] font-bold text-orange-300 hover:text-white transition cursor-pointer"
                    >
                      Devenir mécanicien agréé
                    </button>
                  )}
                </div>
              </div>

              {/* CARTE 3 : ESPACE ADMIN */}
              <div
                onClick={() => openSpace("ADMIN")}
                className="p-6 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-indigo-400 rounded-3xl transition-all duration-300 cursor-pointer flex flex-col justify-between group shadow-xl hover:-translate-y-1"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                    <Shield className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 block mb-1">
                      Supervision &amp; Régulation
                    </span>
                    <h3 className="text-lg font-black text-white group-hover:text-indigo-400 transition">
                      Espace Administration
                    </h3>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                      Validation des pièces justificatives des mécaniciens, supervision des tarifs et suivi des interventions.
                    </p>
                  </div>
                </div>

                <div className="pt-6 space-y-2">
                  <span className="w-full py-3 bg-indigo-600 group-hover:bg-indigo-700 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20">
                    <span>{currentUser?.role === "ADMIN" ? "Ouvrir l'Espace Admin" : "Connexion Admin"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                  <span className="block text-center py-1.5 text-[11px] font-medium text-slate-500">
                    Accès restreint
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

      {/* 2. ÉCRAN DE CONNEXION STRICTE */}
      {currentView === "login" && (
        <LoginScreen
          initialRole={loginRole}
          onBack={() => setCurrentView("portal")}
          onLoginSuccess={handleLoginSuccess}
          onGoToRegister={(preferred) =>
            setCurrentView(preferred === "MECHANIC" ? "mechanic_register" : preferred === "CLIENT" ? "client_register" : "role_choice")
          }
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
          onBack={() => setCurrentView("portal")}
          onSuccess={handleClientRegisterSuccess}
          onGoToLogin={() => {
            setLoginRole("CLIENT");
            setCurrentView("login");
          }}
        />
      )}

      {/* 5. INSCRIPTION MÉCANICIEN */}
      {currentView === "mechanic_register" && (
        <MechanicRegister
          onBack={() => setCurrentView("portal")}
          onSuccess={handleMechanicRegisterSuccess}
          onGoToLogin={() => {
            setLoginRole("MECHANIC");
            setCurrentView("login");
          }}
        />
      )}
    </div>
  );
}
