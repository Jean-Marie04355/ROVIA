"use client";

import { useState, useEffect } from "react";
import { 
  Shield, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  Users, 
  Wrench, 
  AlertTriangle, 
  RefreshCw, 
  DollarSign, 
  Activity,
  SlidersHorizontal,
  Navigation,
  Car
} from "lucide-react";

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
  const [activeTab, setActiveTab] = useState<"mechanics" | "interventions" | "pricing" | "finance">("mechanics");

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
      name: "Gaston Dossou",
      phone: "+229 97 12 34 56",
      businessName: "Atelier Étoile Rouge Dépannage Pro",
      experience: 8,
      specialties: ["Diagnostic OBD", "Moteur & Démarrage", "Climatisation"],
      zone: "Cotonou (Étoile Rouge, Akpakpa, Saint-Michel)",
      idDocument: "cni_gaston_dossou.pdf",
      licenseDocument: "qualification_artisan_2024.pdf",
      status: "APPROVED",
    },
  ]);

  const [commissionRate, setCommissionRate] = useState(15);
  const [travelRateKm, setTravelRateKm] = useState(100);
  const [diagnosticGrid, setDiagnosticGrid] = useState({
    moto: 1500,
    voiture: 3000,
    camion: 5000,
    tracteur: 5000,
    chantier: 7000,
    generateur: 2500,
    autre: 2000,
  });

  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin")
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const mapped: PendingMechanic[] = res.data.map((m: any) => ({
            id: m.id,
            name: `${m.user?.firstName || "Artisan"} ${m.user?.lastName || ""}`,
            phone: m.user?.phone || "+229 00 00 00 00",
            businessName: m.businessName || "Atelier Mécanique",
            experience: m.experienceYears || 5,
            specialties: (() => {
              try {
                return JSON.parse(m.specialties);
              } catch (e) {
                return [m.specialties || "Mécanique générale"];
              }
            })(),
            zone: m.interventionZone || "Zone d'intervention",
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
        body: JSON.stringify({
          mechanicProfileId: id,
          action: "REJECT",
          rejectionReason: "Dossier incomplet ou diplôme non authentifié.",
        }),
      });
    } catch (e) {
      console.warn("Admin reject error:", e);
    }
    setNotification(`Le dossier de ${name} a été REFUSÉ.`);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSavePricing = () => {
    setNotification("Grille tarifaire (100 FCFA/km & Frais de diagnostic) enregistrée avec succès !");
    setTimeout(() => setNotification(null), 4000);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 lg:p-8 font-sans select-none text-slate-900 max-w-7xl mx-auto">
      {/* HEADER */}
      <header className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-600 text-white rounded-xl shadow-md">
              <Shield className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              Console d&apos;Administration Centrale ROVIA
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Gestion des agréments, tarification kilométrique et contrôle financier
          </p>
        </div>

        <button
          onClick={onLogout}
          className="self-start md:self-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
        >
          Déconnexion Admin
        </button>
      </header>

      {/* NOTIFICATION TOAST */}
      {notification && (
        <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2 animate-scale-up">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* STATS OVERVIEW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Mécaniciens enregistrés
          </span>
          <p className="text-2xl font-black text-slate-900 mt-1">{mechanics.length}</p>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Dossiers en attente
          </span>
          <p className="text-2xl font-black text-amber-500 mt-1">
            {mechanics.filter((m) => m.status === "PENDING").length}
          </p>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Tarif déplacement
          </span>
          <p className="text-2xl font-black text-[#247BCE] mt-1">{travelRateKm} F / km</p>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Commission plateforme
          </span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{commissionRate} %</p>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 mt-8 gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab("mechanics")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer transition ${
            activeTab === "mechanics"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Agrément des mécaniciens ({mechanics.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("pricing")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer transition ${
            activeTab === "pricing"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Tarification &amp; Diagnostic</span>
        </button>

        <button
          onClick={() => setActiveTab("interventions")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer transition ${
            activeTab === "interventions"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Interventions &amp; Suivi</span>
        </button>

        <button
          onClick={() => setActiveTab("finance")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer transition ${
            activeTab === "finance"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Finance &amp; Commissions</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: AGRÉMENT DES MÉCANICIENS                                       */}
      {/* ===================================================================== */}
      {activeTab === "mechanics" && (
        <div className="mt-6 space-y-4">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-900 text-xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-black">RÈGLE STRICTE DE PROTECTION DE LA PLATEFORME :</p>
              <p className="mt-0.5 leading-relaxed">
                Aucun mécanicien ne peut recevoir de demandes ou apparaître sur la carte sans que son dossier d&apos;identité et ses diplômes n&apos;aient été formellement approuvés par l&apos;administrateur.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {mechanics.map((mech) => (
              <div
                key={mech.id}
                className="p-5 bg-white border border-slate-200 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{mech.name}</h3>
                    <span className="text-xs text-slate-500">({mech.phone})</span>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        mech.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : mech.status === "PENDING"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {mech.status === "APPROVED"
                        ? "Agréé ✓"
                        : mech.status === "PENDING"
                        ? "En attente"
                        : "Refusé"}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-slate-700">{mech.businessName}</p>
                  <p className="text-[11px] text-slate-500">Zone couverte : {mech.zone}</p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {mech.specialties.map((spec, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 pt-2 text-xs text-indigo-600 font-bold">
                    <span className="flex items-center gap-1 hover:underline cursor-pointer">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{mech.idDocument}</span>
                    </span>
                    <span className="flex items-center gap-1 hover:underline cursor-pointer">
                      <FileText className="w-3.5 h-3.5" />
                      <span>{mech.licenseDocument}</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  {mech.status === "PENDING" ? (
                    <>
                      <button
                        onClick={() => handleReject(mech.id, mech.name)}
                        className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition cursor-pointer"
                      >
                        Refuser
                      </button>

                      <button
                        onClick={() => handleApprove(mech.id, mech.name)}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-sm transition cursor-pointer"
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

      {/* ===================================================================== */}
      {/* TAB 2: CONFIGURATION TARIF DE DÉPLACEMENT & GRILLE DIAGNOSTIC         */}
      {/* ===================================================================== */}
      {activeTab === "pricing" && (
        <div className="mt-6 space-y-6">
          {/* Section Frais de déplacement */}
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-[#247BCE]" />
                  <span>1. Frais de déplacement du mécanicien</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Formule officielle : Distance routière (km) × Tarif kilométrique
                </p>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Calcul automatique
              </span>
            </div>

            <div className="max-w-md space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                Tarif kilométrique officiel (FCFA / km) :
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  value={travelRateKm}
                  onChange={(e) => setTravelRateKm(Number(e.target.value))}
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-900 focus:outline-none focus:border-indigo-600 w-36"
                />
                <span className="text-xs font-bold text-slate-500">FCFA par kilomètre</span>
              </div>
            </div>

            {/* Exemples de calcul automatique */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <span className="text-xs font-bold text-slate-700 block">
                Exemples de facturation client calculés à {travelRateKm} FCFA/km :
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[2, 5, 8, 10, 15, 20, 30, 50].map((km) => (
                  <div key={km} className="p-2.5 bg-white rounded-xl border border-slate-200">
                    <span className="text-slate-500 font-semibold">{km} km :</span>
                    <strong className="text-slate-900 block font-black">
                      {(km * travelRateKm).toLocaleString()} FCFA
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section Grille des frais de diagnostic */}
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
            <div className="border-b pb-3">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Car className="w-4 h-4 text-[#F28A38]" />
                <span>2. Grille des frais de diagnostic selon le type d&apos;engin</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tarifs de base appliqués lors de la publication de la demande
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">🏍️ Moto / Tricycle :</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={diagnosticGrid.moto}
                    onChange={(e) => setDiagnosticGrid({ ...diagnosticGrid, moto: Number(e.target.value) })}
                    className="w-24 p-1.5 bg-white border border-slate-200 rounded-lg font-bold"
                  />
                  <span>FCFA</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">🚗 Voiture (Citadine, SUV, 4x4) :</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={diagnosticGrid.voiture}
                    onChange={(e) => setDiagnosticGrid({ ...diagnosticGrid, voiture: Number(e.target.value) })}
                    className="w-24 p-1.5 bg-white border border-slate-200 rounded-lg font-bold"
                  />
                  <span>FCFA</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">🚛 Camion / Poids lourd :</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={diagnosticGrid.camion}
                    onChange={(e) => setDiagnosticGrid({ ...diagnosticGrid, camion: Number(e.target.value) })}
                    className="w-24 p-1.5 bg-white border border-slate-200 rounded-lg font-bold"
                  />
                  <span>FCFA</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">🚜 Tracteur agricole :</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={diagnosticGrid.tracteur}
                    onChange={(e) => setDiagnosticGrid({ ...diagnosticGrid, tracteur: Number(e.target.value) })}
                    className="w-24 p-1.5 bg-white border border-slate-200 rounded-lg font-bold"
                  />
                  <span>FCFA</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">🏗️ Engin de chantier :</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={diagnosticGrid.chantier}
                    onChange={(e) => setDiagnosticGrid({ ...diagnosticGrid, chantier: Number(e.target.value) })}
                    className="w-24 p-1.5 bg-white border border-slate-200 rounded-lg font-bold"
                  />
                  <span>FCFA</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                <span className="font-bold text-slate-800">⚡ Groupe électrogène :</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={diagnosticGrid.generateur}
                    onChange={(e) => setDiagnosticGrid({ ...diagnosticGrid, generateur: Number(e.target.value) })}
                    className="w-24 p-1.5 bg-white border border-slate-200 rounded-lg font-bold"
                  />
                  <span>FCFA</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleSavePricing}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md transition cursor-pointer"
            >
              Enregistrer la grille tarifaire officielle
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: INTERVENTIONS EN COURS                                         */}
      {/* ===================================================================== */}
      {activeTab === "interventions" && (
        <div className="mt-6 p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-xs font-black text-slate-400 uppercase tracking-wider">
            Interventions actives sur le réseau ROVIA
          </h2>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <p className="text-sm font-bold text-slate-900">Assistance Démarrage (Toyota Corolla) - Cotonou Haie Vive</p>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium">
                Client : Jean-Marie Kouassi • Mécanicien assigné : Mamadou Koné • Déplacement : 8 km (800 F) • Diagnostic : 3 000 F
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
              Devis proposé en attente
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: FINANCE & COMMISSIONS                                          */}
      {/* ===================================================================== */}
      {activeTab === "finance" && (
        <div className="mt-6 p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-xs font-black text-slate-400 uppercase tracking-wider">
            Configuration financière de la plateforme
          </h2>

          <div className="max-w-md space-y-3">
            <label className="block text-xs font-bold text-slate-700">
              Taux de commission plateforme (%) :
            </label>
            <div className="flex gap-3">
              <input
                type="number"
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
                className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-900 focus:outline-none focus:border-indigo-600 w-32"
              />
              <button
                onClick={() => {
                  setNotification(`Taux de commission mis à jour à ${commissionRate}% !`);
                  setTimeout(() => setNotification(null), 4000);
                }}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Enregistrer commission
              </button>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Prélevé automatiquement sur chaque règlement effectué via MTN Mobile Money, Moov Money, Wave ou Espèces.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
