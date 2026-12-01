"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    fetchCurrentUser().then((u) => {
      if (!u || u.role !== "ADMIN") {
        router.replace("/?login=ADMIN");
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

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <AdminDashboard onLogout={handleLogout} />
    </main>
  );
}
