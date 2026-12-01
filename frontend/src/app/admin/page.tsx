"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import LoginScreen from "@/components/LoginScreen";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    fetchCurrentUser().then((u) => {
      if (u && u.role === "ADMIN") {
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
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black mx-auto animate-pulse">
            RO
          </div>
          <p className="text-xs font-bold text-slate-600">Vérification des accès Administrateur...</p>
        </div>
      </main>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <main className="min-h-screen bg-slate-50 flex flex-col justify-center">
        <LoginScreen
          lockedRole="ADMIN"
          onBack={() => router.push("/")}
          onLoginSuccess={(_role, loggedUser) => setUser(loggedUser)}
          onGoToRegister={() => {}}
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <AdminDashboard onLogout={handleLogout} />
    </main>
  );
}
