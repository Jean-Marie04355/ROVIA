"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoviaMechanicHome, { VerificationStatus } from "@/components/RoviaMechanicHome";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";

export default function MechanicPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    fetchCurrentUser().then((u) => {
      if (!u || u.role !== "MECHANIC") {
        router.replace("/?login=MECHANIC");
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
          <div className="w-10 h-10 rounded-2xl bg-[#F28A38] text-white flex items-center justify-center font-black mx-auto animate-pulse">
            RO
          </div>
          <p className="text-xs font-bold text-slate-600">Vérification de votre session Mécanicien Pro...</p>
        </div>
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
