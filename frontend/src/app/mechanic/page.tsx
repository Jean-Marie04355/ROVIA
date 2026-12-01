"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoviaMechanicHome, { VerificationStatus } from "@/components/RoviaMechanicHome";
import LoginScreen from "@/components/LoginScreen";
import MechanicRegister from "@/components/MechanicRegister";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";

export default function MechanicPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "register") {
        setAuthMode("register");
      }
    }

    fetchCurrentUser().then((u) => {
      if (u && u.role === "MECHANIC") {
        setUser(u);
      }
      setCheckingAuth(false);
    });
  }, []);

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    router.push("/");
  };

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#F28A38] text-white flex items-center justify-center font-black mx-auto animate-pulse">
            RO
          </div>
          <p className="text-xs font-bold text-slate-600">Chargement de l&apos;Espace Mécanicien Pro...</p>
        </div>
      </main>
    );
  }

  if (!user || user.role !== "MECHANIC") {
    return (
      <main className="min-h-screen bg-slate-50 flex flex-col justify-center">
        {authMode === "login" ? (
          <LoginScreen
            lockedRole="MECHANIC"
            onBack={() => router.push("/")}
            onLoginSuccess={(_role, loggedUser) => setUser(loggedUser)}
            onGoToRegister={() => setAuthMode("register")}
          />
        ) : (
          <MechanicRegister
            showModeTabs
            onBack={() => router.push("/")}
            onSuccess={(createdUser) => setUser(createdUser)}
            onGoToLogin={() => setAuthMode("login")}
          />
        )}
      </main>
    );
  }

  const status = (user.mechanicProfile?.verificationStatus || "PENDING") as VerificationStatus;

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <RoviaMechanicHome
        initialStatus={status}
        mechanicId={user.mechanicProfile?.id}
        mechanicName={`${user.firstName} ${user.lastName}`.trim()}
        mechanicProfile={user.mechanicProfile}
        onLogout={handleLogout}
      />
    </main>
  );
}
