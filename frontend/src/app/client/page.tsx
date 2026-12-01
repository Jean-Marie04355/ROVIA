"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ClientDashboard from "@/components/ClientDashboard";
import LoginScreen from "@/components/LoginScreen";
import ClientRegister from "@/components/ClientRegister";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";

export default function ClientPage() {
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
      if (u && u.role === "CLIENT") {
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
      <main className="w-full h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#247BCE] text-white flex items-center justify-center font-black mx-auto animate-pulse">
            RO
          </div>
          <p className="text-xs font-bold text-slate-500">Chargement de l&apos;Espace Client...</p>
        </div>
      </main>
    );
  }

  if (!user || user.role !== "CLIENT") {
    return (
      <main className="min-h-screen bg-slate-50 flex flex-col justify-center">
        {authMode === "login" ? (
          <LoginScreen
            lockedRole="CLIENT"
            onBack={() => router.push("/")}
            onLoginSuccess={(_role, loggedUser) => setUser(loggedUser)}
            onGoToRegister={() => setAuthMode("register")}
          />
        ) : (
          <ClientRegister
            showModeTabs
            onBack={() => router.push("/")}
            onSuccess={(createdUser) => setUser(createdUser)}
            onGoToLogin={() => setAuthMode("login")}
          />
        )}
      </main>
    );
  }

  return (
    <main className="w-full h-screen overflow-hidden bg-slate-900">
      <ClientDashboard
        clientName={user.firstName}
        currentUser={user}
        onLogout={handleLogout}
      />
    </main>
  );
}
