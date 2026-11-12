"use client";

import { useRouter } from "next/navigation";
import RoviaMechanicHome from "@/components/RoviaMechanicHome";

export default function MechanicPage() {
  const router = useRouter();

  const handleLogout = () => {
    router.push("/");
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <RoviaMechanicHome
        initialStatus="APPROVED"
        mechanicName="Mamadou Koné"
        onLogout={handleLogout}
      />
    </main>
  );
}
