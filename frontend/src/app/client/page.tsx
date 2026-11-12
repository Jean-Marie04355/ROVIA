"use client";

import { useRouter } from "next/navigation";
import ClientDashboard from "@/components/ClientDashboard";

export default function ClientPage() {
  const router = useRouter();

  const handleLogout = () => {
    router.push("/");
  };

  return (
    <main className="w-full h-screen overflow-hidden bg-slate-900">
      <ClientDashboard clientName="Jean-Marie" onLogout={handleLogout} />
    </main>
  );
}
