"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ClientDashboard from "@/components/ClientDashboard";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";

export default function ClientPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    fetchCurrentUser().then((u) => {
      if (!u || u.role !== "CLIENT") {
        router.replace("/?login=CLIENT");
        return;
      }
      setUser(u);
      setCheckingAuth(false);
    });
  }, [router]);

  const handleLogout = async () => {
    await logoutUser();
    router.push("/");
  };

  if (checkingAuth || !user) {
    return (
      <main className="w-full h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-[#247BCE] text-white flex items-center justify-center font-black mx-auto animate-pulse">
            RO
          </div>
          <p className="text-xs font-bold text-slate-300">Vérification de votre session client...</p>
        </div>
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
