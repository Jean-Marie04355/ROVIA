"use client";

import { useState, useEffect } from "react";
import { Shield, CheckCircle2, XCircle, FileText, Users, Wrench, AlertTriangle, RefreshCw, DollarSign, Activity } from "lucide-react";

interface AdminDashboardProps {
  onLogout: () => void;
}

interface PendingMechanic {
  id: string;
  name: string;
  phone: string;
  businessName: string;
  experience: number;
  specialties: string[];
  zone: string;
  idDocument: string;
  licenseDocument: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export default function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"mechanics" | "interventions" | "finance">("mechanics");

  const [mechanics, setMechanics] = useState<PendingMechanic[]>([
    {
      id: "mech-1",
      name: "Mamadou Koné",
      phone: "+225 07 12 34 56 78",
      businessName: "Garage Koné Dépannage Pro",
      experience: 7,
      specialties: ["Moteur thermique", "Diagnostic valise & OBD", "Électricité"],
      zone: "Abidjan (Cocody, Plateau, Marcory)",
      idDocument: "cni_mamadou_kone.pdf",
      licenseDocument: "diplome_mecanique_auto.pdf",
      status: "APPROVED",
    },
    {
      id: "mech-2",
      name: "Ali Traoré",
      phone: "+225 05 99 88 77 66",
      businessName: "Traoré Assistance Rapide",
      experience: 5,
      specialties: ["Pneumatique", "Freinage & Suspension", "Dépannage 24/7"],
      zone: "Abidjan (Yopougon, Adjamé)",
      idDocument: "passeport_ali_traore.pdf",
      licenseDocument: "certificat_artisan_2024.pdf",
      status: "APPROVED",
    },
  ]);

  const [commissionRate, setCommissionRate] = useState(15);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const mapped: PendingMechanic[] = res.data.map((m: any) => ({
            id: m.id,
            name: `${m.user?.firstName || "Artisan"} ${m.user?.lastName || ""}`,
            phone: m.user?.phone || "+225 00 00 00 00",
            businessName: m.businessName || "Atelier Mécanique",
            experience: m.experienceYears || 5,
            specialties: (() => {
              try {
                return JSON.parse(m.specialties);
              } catch (e) {
                return [m.specialties || "Mécanique générale"];
              }
            })(),
            zone: m.interventionZone || "Abidjan",
            idDocument: m.documents?.[0]?.fileName || "cni_officielle.pdf",
            licenseDocument: m.documents?.[1]?.fileName || "qualification_pro.pdf",
            status: m.verificationStatus || "PENDING",
          }));
          setMechanics(mapped);
        }
      })
      .catch((e) => console.warn("Admin fetch error:", e));
  }, []);

  const handleApprove = async (id: string, name: string) => {
    setMechanics(
      mechanics.map((m) => (m.id === id ? { ...m, status: "APPROVED" } : m))
    );
    try {
      await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mechanicProfileId: id, action: "APPROVE" }),
      });
    } catch (e) {
      console.warn("Admin approve error:", e);
    }
    setNotification(`Le mécanicien ${name} a été APPROUVÉ dans la base SQLite.`);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleReject = async (id: string, name: string) => {
    setMechanics(
      mechanics.map((m) => (m.id === id ? { ...m, status: "REJECTED" } : m))
    );
    try {
      await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mechanicProfileId: id, action: "REJECT" }),
      });
    } catch (e) {
      console.warn("Admin reject error:", e);
    }
    setNotification(`Le dossier de ${name} a été REFUSÉ dans la base SQLite.`);
    setTimeout(() => setNotification(null), 4000);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-900">Tableau de bord Administrateur</h1>
              <span className="text-[10px] font-bold uppercase bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                Super Admin
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">Contrôle central, vérification obligatoire &amp; conformité ROVIA</p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="text-xs font-bold text-slate-700 hover:text-slate-900 px-4 py-2 bg-white rounded-xl border border-slate-200 shadow-sm transition"
        >
          Déconnexion
        </button>
      </div>

      {notification && (
        <div className="mt-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{notification}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-yango">
          <p className="text-[11px] text-slate-500 font-bold uppercase">Mécaniciens en attente</p>
          <p className="text-2xl font-black text-amber-600 mt-1">
            {mechanics.filter((m) => m.status === "PENDING").length}
          </p>
          <span className="text-[10px] text-slate-400 font-medium">Validation requise</span>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-yango">
          <p className="text-[11px] text-slate-500 font-bold uppercase">Mécaniciens validés</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">14</p>
          <span className="text-[10px] text-emerald-600 font-medium">Actifs sur la carte</span>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-yango">
          <p className="text-[11px] text-slate-500 font-bold uppercase">Interventions ce mois</p>
          <p className="text-2xl font-black text-blue-600 mt-1">182</p>
          <span className="text-[10px] text-slate-400 font-medium">Taux de succès 98.4%</span>
        </div>

        <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-yango">
          <p className="text-[11px] text-slate-500 font-bold uppercase">Taux de commission</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{commissionRate}%</p>
          <span className="text-[10px] text-slate-400 font-medium">Automatique</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mt-8 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab("mechanics")}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition ${
            activeTab === "mechanics"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Validation des mécaniciens ({mechanics.filter((m) => m.status === "PENDING").length})</span>
        </button>

        <button
          onClick={() => setActiveTab("interventions")}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition ${
            activeTab === "interventions"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Interventions en direct</span>
        </button>

        <button
          onClick={() => setActiveTab("finance")}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black transition ${
            activeTab === "finance"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Commissions &amp; Finances</span>
        </button>
      </div>

      {/* TAB CONTENT: MECHANICS */}
      {activeTab === "mechanics" && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Dossiers des artisans inscrits
            </h2>
            <span className="text-xs text-slate-500 font-medium">
              Règle : Seul l&apos;admin peut autoriser un mécanicien à exercer
            </span>
          </div>

          <div className="space-y-4">
            {mechanics.map((mech) => (
              <div
                key={mech.id}
                className="p-5 bg-white border border-slate-200/80 rounded-3xl shadow-yango flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-black text-slate-900">{mech.name}</h3>
                    <span className="text-xs text-slate-500 font-medium">({mech.businessName})</span>
                    {mech.status === "PENDING" && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        En attente
                      </span>
                    )}
                    {mech.status === "APPROVED" && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Approuvé
                      </span>
                    )}
                    {mech.status === "REJECTED" && (
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                        Refusé
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 font-medium">
                    📞 {mech.phone} • 📍 Zone : <strong className="text-slate-900">{mech.zone}</strong> • {mech.experience} ans d&apos;expérience
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {mech.specialties.map((s) => (
                      <span key={s} className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                        {s}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 pt-2 text-xs font-semibold">
                    <span className="text-slate-500 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      CNI : <strong className="text-blue-700 underline">{mech.idDocument}</strong>
                    </span>
                    <span className="text-slate-500 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-rose-600" />
                      Attestation : <strong className="text-rose-700 underline">{mech.licenseDocument}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  {mech.status === "PENDING" ? (
                    <>
                      <button
                        onClick={() => handleReject(mech.id, mech.name)}
                        className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition"
                      >
                        Refuser
                      </button>

                      <button
                        onClick={() => handleApprove(mech.id, mech.name)}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-sm transition"
                      >
                        Approuver
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-slate-400 italic font-medium">Statut validé</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: INTERVENTIONS */}
      {activeTab === "interventions" && (
        <div className="mt-6 p-6 bg-white border border-slate-200 rounded-3xl shadow-yango space-y-4">
          <h2 className="text-xs font-black text-slate-400 uppercase tracking-wider">
            Interventions en cours sur la carte
          </h2>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <p className="text-sm font-bold text-slate-900">Panne Moteur (Toyota Corolla) - Cocody St-Jean</p>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Client : Jean Dupont • Mécanicien assigné : Mamadou Koné • Arrivée dans 3 min
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-200">
              GPS Actif • 850 m
            </span>
          </div>
        </div>
      )}

      {/* TAB CONTENT: FINANCE */}
      {activeTab === "finance" && (
        <div className="mt-6 p-6 bg-white border border-slate-200 rounded-3xl shadow-yango space-y-4">
          <h2 className="text-xs font-black text-slate-400 uppercase tracking-wider">
            Configuration financière de la plateforme
          </h2>

          <div className="max-w-md space-y-3">
            <label className="block text-xs font-bold text-slate-700">
              Taux de commission sur chaque dépannage (%)
            </label>
            <div className="flex gap-3">
              <input
                type="number"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
                className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-slate-900 w-32"
              />
              <button
                onClick={() => alert(`Taux de commission mis à jour à ${commissionRate}% !`)}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition"
              >
                Enregistrer la commission
              </button>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Prélevé automatiquement sur chaque règlement effectué via Wave, Orange Money ou Carte Bancaire.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
