"use client";

import { useState, useEffect } from "react";
import IntroAnimation from "@/components/IntroAnimation";
import Onboarding from "@/components/Onboarding";
import RoleChoice from "@/components/RoleChoice";
import ClientRegister from "@/components/ClientRegister";
import MechanicRegister from "@/components/MechanicRegister";
import MechanicVerificationPortal from "@/components/MechanicVerificationPortal";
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
  const [currentView, setCurrentView] = useState<AppView>("intro");
  const [activeUser, setActiveUser] = useState<{
    role: "CLIENT" | "MECHANIC" | "ADMIN";
    name: string;
    details?: any;
  } | null>(null);

  // Check if onboarding was already seen in localStorage
  useEffect(() => {
    try {
      const seenOnboarding = localStorage.getItem("rovia_onboarding_completed");
      if (seenOnboarding === "true") {
        // User has already completed onboarding, default to role choice
        // (but they can re-watch intro anytime)
      }
    } catch {
      // ignore
    }
  }, []);

  const handleIntroComplete = () => {
    setCurrentView("onboarding");
  };

  const handleOnboardingComplete = () => {
    try {
      localStorage.setItem("rovia_onboarding_completed", "true");
    } catch {}
    setCurrentView("role_choice");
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
    setActiveUser(null);
    setCurrentView("role_choice");
  };

  return (
    <div className="min-h-screen bg-[#0B131E] text-slate-100 flex flex-col justify-center">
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

      {/* 6. MECHANIC VERIFICATION PORTAL (6 STATUSES) */}
      {currentView === "mechanic_verification" && (
        <MechanicVerificationPortal
          initialStatus={activeUser?.details?.verificationStatus || "PENDING"}
          mechanicName={activeUser?.name || "Mamadou Koné"}
          onLogout={handleLogout}
        />
      )}

      {/* 7. LOGIN SCREEN (ROLE TABS & DEMO CREDENTIALS) */}
      {currentView === "login" && (
        <LoginScreen
          onBack={() => setCurrentView("role_choice")}
          onLoginSuccess={handleLoginSuccess}
          onGoToRegister={() => setCurrentView("role_choice")}
        />
      )}

      {/* 8. CLIENT DASHBOARD */}
      {currentView === "client_dashboard" && (
        <ClientDashboard
          clientName={activeUser?.name || "Jean Dupont"}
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
