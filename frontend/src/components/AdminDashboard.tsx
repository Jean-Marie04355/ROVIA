"use client";

import { useState } from "react";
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

  // Sample pending mechanics to demonstrate administrative approval
  const [mechanics, setMechanics] = useState<PendingMechanic[]>([
    {
      id: "mech-1",
      name: "Mamadou Koné",
      phone: "+225 07 12 34 56 78",
      businessName: "Garage Koné Dépannage Pro",
      experience: 5,
      specialties: ["Moteur thermique", "Diagnostic valise & OBD", "Électricité"],
      zone: "Abidjan (Cocody, Plateau, Marcory)",
      idDocument: "cni_mamadou_kone.pdf",
      licenseDocument: "diplome_mecanique_auto.pdf",
      status: "PENDING",
    },
    {
      id: "mech-2",
      name: "Ali Traoré",
      phone: "+225 05 99 88 77 66",
      businessName: "Traoré Assistance Rapide",
      experience: 8,
      specialties: ["Pneumatique", "Freinage & Suspension", "Dépannage 24/7"],
      zone: "Abidjan (Yopougon, Adjamé)",
      idDocument: "passeport_ali_traore.pdf",
      licenseDocument: "certificat_artisan_2024.pdf",
      status: "PENDING",
    },
  ]);

  const [commissionRate, setCommissionRate] = useState(15);
  const [notification, setNotification] = useState<string | null>(null);

  const handleApprove = (id: string, name: string) => {
    setMechanics(
      mechanics.map((m) => (m.id === id ? { ...m, status: "APPROVED" } : m))
    );
    setNotification(`Le mécanicien ${name} a été APPROUVÉ. Il peut désormais recevoir des demandes.`);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleReject = (id: string, name: string) => {
    setMechanics(
      mechanics.map((m) => (m.id === id ? { ...m, status: "REJECTED" } : m))
    );
    setNotification(`Le dossier de ${name} a été REFUSÉ.`);
    setTimeout(() => setNotification(null), 4000);
  };

  return (
    <div className="min-h-screen bg-[#0B131E] p-6 max-w-6xl mx-auto">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-800 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">Tableau de bord Administrateur</h1>
              <span className="text-[10px] font-bold uppercase bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/30">
                Super Admin
              </span>
            </div>
            <p className="text-xs text-slate-400">Gestion centrale, validation obligatoire &amp; conformité ROVIA</p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="text-xs text-slate-400 hover:text-white px-4 py-2 bg-slate-900 rounded-lg border border-slate-800 transition self-start md:self-auto"
        >
          Déconnexion Admin
        </button>
      </div>

      {notification && (
        <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{notification}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="p-4 bg-rovia-card border border-rovia-border rounded-xl">
          <p className="text-[11px] text-slate-400 font-semibold uppercase">Mécaniciens en attente</p>
          <p className="text-2xl font-black text-amber-400 mt-1">
            {mechanics.filter((m) => m.status === "PENDING").length}
          </p>
          <span className="text-[10px] text-slate-500">Examen des justificatifs requis</span>
        </div>

        <div className="p-4 bg-rovia-card border border-rovia-border rounded-xl">
          <p className="text-[11px] text-slate-400 font-semibold uppercase">Mécaniciens validés</p>
          <p className="text-2xl font-black text-emerald-400 mt-1">14</p>
          <span className="text-[10px] text-emerald-500">Autorisés à intervenir</span>
        </div>

        <div className="p-4 bg-rovia-card border border-rovia-border rounded-xl">
          <p className="text-[11px] text-slate-400 font-semibold uppercase">Interventions ce mois</p>
          <p className="text-2xl font-black text-cyan-400 mt-1">182</p>
          <span className="text-[10px] text-slate-500">Taux de résolution 98.4%</span>
        </div>

        <div className="p-4 bg-rovia-card border border-rovia-border rounded-xl">
          <p className="text-[11px] text-slate-400 font-semibold uppercase">Taux de commission</p>
          <p className="text-2xl font-black text-indigo-400 mt-1">{commissionRate}%</p>
          <span className="text-[10px] text-slate-500">Configuré par l&apos;admin</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mt-8 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("mechanics")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition ${
            activeTab === "mechanics"
              ? "bg-rovia-electric text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Validation des mécaniciens ({mechanics.filter((m) => m.status === "PENDING").length})</span>
        </button>

        <button
          onClick={() => setActiveTab("interventions")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition ${
            activeTab === "interventions"
              ? "bg-rovia-electric text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Interventions en direct</span>
        </button>

        <button
          onClick={() => setActiveTab("finance")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition ${
            activeTab === "finance"
              ? "bg-rovia-electric text-white"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>Commissions &amp; Finances</span>
        </button>
      </div>

      {/* TAB CONTENT: MECHANICS VALIDATION */}
      {activeTab === "mechanics" && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Dossiers des mécaniciens inscrits
            </h2>
            <span className="text-xs text-slate-400">
              Règle : Seul l&apos;admin peut approuver l&apos;accès à la plateforme
            </span>
          </div>

          <div className="space-y-4">
            {mechanics.map((mech) => (
              <div
                key={mech.id}
                className="p-5 bg-rovia-card border border-rovia-border rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">{mech.name}</h3>
                    <span className="text-xs text-slate-400 font-medium">({mech.businessName})</span>
                    {mech.status === "PENDING" && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        En attente de validation
                      </span>
                    )}
                    {mech.status === "APPROVED" && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                        Approuvé &amp; Actif
                      </span>
                    )}
                    {mech.status === "REJECTED" && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/30">
                        Refusé
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400">
                    📞 {mech.phone} • 📍 Zone : <strong className="text-slate-300">{mech.zone}</strong> • {mech.experience} ans d&apos;expérience
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {mech.specialties.map((s) => (
                      <span key={s} className="text-[10px] bg-slate-900 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                        {s}
                      </span>
                    ))}
                  </div>

                  {/* Documents inspection links */}
                  <div className="flex items-center gap-3 pt-2 text-xs">
                    <span className="text-slate-400 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-cyan-400" />
                      Pièce d&apos;identité : <strong className="text-cyan-300 underline">{mech.idDocument}</strong>
                    </span>
                    <span className="text-slate-400 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-rovia-orange" />
                      Attestation : <strong className="text-orange-300 underline">{mech.licenseDocument}</strong>
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 self-end md:self-center">
                  {mech.status === "PENDING" ? (
                    <>
                      <button
                        onClick={() => handleReject(mech.id, mech.name)}
                        className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-300 hover:text-white text-xs font-bold rounded-lg border border-rose-500/30 transition flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Refuser</span>
                      </button>

                      <button
                        onClick={() => handleApprove(mech.id, mech.name)}
                        className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg shadow-md transition flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approuver le profil</span>
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-slate-500 italic">Décision enregistrée</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: DIRECT INTERVENTIONS */}
      {activeTab === "interventions" && (
        <div className="mt-6 p-5 bg-rovia-card border border-rovia-border rounded-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Interventions en cours sur le réseau
          </h2>

          <div className="space-y-3">
            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <p className="text-sm font-bold text-white">Panne Moteur (Toyota Corolla) - Cocody St-Jean</p>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Client : Jean Dupont • Mécanicien assigné : Mamadou Koné • Arrivée dans 4 min
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-rovia-electric/20 text-cyan-300 border border-rovia-electric/30 rounded-lg">
                En route (GPS actif)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: FINANCE */}
      {activeTab === "finance" && (
        <div className="mt-6 p-5 bg-rovia-card border border-rovia-border rounded-xl space-y-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">
            Configuration financière de la plateforme
          </h2>

          <div className="max-w-md space-y-3">
            <label className="block text-xs font-semibold text-slate-300">
              Taux de commission sur les dépannages (%)
            </label>
            <div className="flex gap-3">
              <input
                type="number"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
                className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500 w-32"
              />
              <button
                onClick={() => alert(`Taux de commission mis à jour à ${commissionRate}% !`)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg transition"
              >
                Enregistrer la commission
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              La commission est automatiquement prélevée sur chaque facture réglée par Mobile Money ou carte bancaire.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
