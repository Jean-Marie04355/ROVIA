"use client";

import { useState } from "react";
import IntroAnimation from "@/components/IntroAnimation";
import Onboarding from "@/components/Onboarding";
import RoleChoice from "@/components/RoleChoice";
import ClientRegister from "@/components/ClientRegister";
import MechanicRegister from "@/components/MechanicRegister";
import RoviaMechanicHome from "@/components/RoviaMechanicHome";
import LoginScreen from "@/components/LoginScreen";
import ClientDashboard from "@/components/ClientDashboard";
import AdminDashboard from "@/components/AdminDashboard";

type AppView =
  | "intro"
  | "onboarding"
  | "role_choice"
  | "client_register"
  | "mechanic_register"
  | "mechanic_verification"
  | "login"
  | "client_dashboard"
  | "admin_dashboard";

export default function RoviaApp() {
  const [currentView, setCurrentView] = useState<AppView>("client_dashboard");
  const [activeUser, setActiveUser] = useState<{
    role: "CLIENT" | "MECHANIC" | "ADMIN";
    name: string;
    details?: any;
  }>({
    role: "CLIENT",
    name: "Jean-Marie",
  });

  const handleIntroComplete = () => {
    setCurrentView("onboarding");
  };

  const handleOnboardingComplete = () => {
    setCurrentView("client_dashboard");
  };

  const handleReplayIntro = () => {
    setCurrentView("intro");
  };

  const handleClientRegisterSuccess = (userData: { firstName: string; lastName: string; phone: string }) => {
    setActiveUser({
      role: "CLIENT",
      name: `${userData.firstName} ${userData.lastName}`,
    });
    setCurrentView("client_dashboard");
  };

  const handleMechanicRegisterSuccess = (mechanicData: any) => {
    setActiveUser({
      role: "MECHANIC",
      name: `${mechanicData.firstName} ${mechanicData.lastName}`,
      details: mechanicData,
    });
    setCurrentView("mechanic_verification");
  };

  const handleLoginSuccess = (role: "CLIENT" | "MECHANIC" | "ADMIN", name: string) => {
    setActiveUser({ role, name });
    if (role === "CLIENT") {
      setCurrentView("client_dashboard");
    } else if (role === "MECHANIC") {
      setCurrentView("mechanic_verification");
    } else {
      setCurrentView("admin_dashboard");
    }
  };

  const handleLogout = () => {
    setCurrentView("role_choice");
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col justify-center">
      {/* Quick Role / View Switcher floating bar at top for easy testing */}
      <div className="fixed top-2 right-2 z-50 flex items-center gap-1 bg-white/95 backdrop-blur-md px-2.5 py-1.5 rounded-full shadow-md border border-slate-200 text-[10px] font-bold">
        <button
          onClick={() => {
            setActiveUser({ role: "CLIENT", name: "Jean-Marie" });
            setCurrentView("client_dashboard");
          }}
          className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
            currentView === "client_dashboard" ? "bg-[#247BCE] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Espace Client
        </button>
        <button
          onClick={() => {
            setActiveUser({ role: "MECHANIC", name: "Mamadou Koné" });
            setCurrentView("mechanic_verification");
          }}
          className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
            currentView === "mechanic_verification" ? "bg-[#101B2A] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Espace Mécanicien Pro
        </button>
        <button
          onClick={() => {
            setActiveUser({ role: "ADMIN", name: "Super Admin" });
            setCurrentView("admin_dashboard");
          }}
          className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
            currentView === "admin_dashboard" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Admin
        </button>
        <button
          onClick={() => setCurrentView("intro")}
          className={`px-2 py-1 rounded-full transition cursor-pointer ${
            currentView === "intro" ? "bg-[#F28A38] text-white shadow-sm" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          Intro
        </button>
      </div>

      {/* 1. CINEMATIC INTRO ANIMATION */}
      {currentView === "intro" && (
        <IntroAnimation onComplete={handleIntroComplete} />
      )}

      {/* 2. ONBOARDING 3 SCREENS */}
      {currentView === "onboarding" && (
        <Onboarding
          onComplete={handleOnboardingComplete}
          onReplayIntro={handleReplayIntro}
        />
      )}

      {/* 3. ROLE CHOICE (CLIENT vs MECHANIC) */}
      {currentView === "role_choice" && (
        <RoleChoice
          onSelectClient={() => setCurrentView("client_register")}
          onSelectMechanic={() => setCurrentView("mechanic_register")}
          onGoToLogin={() => setCurrentView("login")}
        />
      )}

      {/* 4. CLIENT REGISTRATION + OTP */}
      {currentView === "client_register" && (
        <ClientRegister
          onBack={() => setCurrentView("role_choice")}
          onSuccess={handleClientRegisterSuccess}
          onGoToLogin={() => setCurrentView("login")}
        />
      )}

      {/* 5. MECHANIC REGISTRATION + DOCUMENTS */}
      {currentView === "mechanic_register" && (
        <MechanicRegister
          onBack={() => setCurrentView("role_choice")}
          onSuccess={handleMechanicRegisterSuccess}
          onGoToLogin={() => setCurrentView("login")}
        />
      )}

      {/* 6. ROVIA PRO MECHANIC HOMEPAGE (UBER / BOLT DRIVER STYLE) */}
      {currentView === "mechanic_verification" && (
        <RoviaMechanicHome
          initialStatus="APPROVED"
          mechanicName={activeUser?.name || "Mamadou Koné"}
          onLogout={handleLogout}
        />
      )}

      {/* 7. LOGIN SCREEN */}
      {currentView === "login" && (
        <LoginScreen
          onBack={() => setCurrentView("role_choice")}
          onLoginSuccess={handleLoginSuccess}
          onGoToRegister={() => setCurrentView("role_choice")}
        />
      )}

      {/* 8. ROVIA CLIENT DASHBOARD & YANGO DISPATCH */}
      {currentView === "client_dashboard" && (
        <ClientDashboard
          clientName={activeUser?.name || "Jean-Marie"}
          onLogout={handleLogout}
        />
      )}

      {/* 9. ADMIN DASHBOARD */}
      {currentView === "admin_dashboard" && (
        <AdminDashboard onLogout={handleLogout} />
      )}
    </div>
  );
}
