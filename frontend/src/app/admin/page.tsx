"use client";

import { useRouter } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";

export default function AdminPage() {
  const router = useRouter();

  const handleLogout = () => {
    router.push("/");
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      <AdminDashboard onLogout={handleLogout} />
    </main>
  );
}
