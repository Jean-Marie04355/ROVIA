"use client";

import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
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
  Car,
  Search,
  MapPin,
  Star,
  MessageSquareWarning,
  Ban,
  RotateCcw,
  Radio,
  LogOut,
  Map as MapIcon,
} from "lucide-react";

const RoviaRealMap = dynamic(() => import("@/components/RoviaRealMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-400">
      Chargement du radar global Cotonou...
    </div>
  ),
});

interface AdminDashboardProps {
  onLogout: () => void;
}

interface AdminMechanic {
  id: string;
  userId: string;
  name: string;
  phone: string;
  email?: string | null;
  businessName: string;
  experience: number;
  specialties: string[];
  zone: string;
  isAvailable: boolean;
  currentLatitude?: number | null;
  currentLongitude?: number | null;
  lastLocationUpdate?: string | null;
  documents: Array<{ id: string; type: string; fileName: string; status: string }>;
  status: "PENDING" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "DOCUMENTS_REQUIRED" | "SUSPENDED";
  rejectionReason?: string | null;
  ratingAverage: number;
  ratingCount: number;
  interventionsCount: number;
  completedPaymentsTotal: number;
  commissionTotal: number;
}

const DEFAULT_FEES: Record<string, number> = {
  moto: 1500,
  voiture: 3000,
  camion: 5000,
  tracteur: 5000,
  chantier: 7000,
  generateur: 2500,
  autre: 2000,
};

const FEE_LABELS: Array<{ key: string; icon: string; label: string }> = [
  { key: "moto", icon: "🏍️", label: "Moto / Tricycle" },
  { key: "voiture", icon: "🚗", label: "Voiture (Citadine, SUV, 4x4)" },
  { key: "camion", icon: "🚛", label: "Camion / Poids lourd" },
  { key: "tracteur", icon: "🚜", label: "Tracteur agricole" },
  { key: "chantier", icon: "🏗️", label: "Engin de chantier" },
  { key: "generateur", icon: "⚡", label: "Groupe électrogène" },
  { key: "autre", icon: "🔧", label: "Autre équipement" },
];

export default function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<
    "mechanics" | "interventions" | "pricing" | "finance" | "clients"
  >("mechanics");

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [mechanics, setMechanics] = useState<AdminMechanic[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);

  const [commissionRate, setCommissionRate] = useState<number>(15);
  const [diagnosticGrid, setDiagnosticGrid] = useState<Record<string, number>>(DEFAULT_FEES);
  const [notification, setNotification] = useState<{ text: string; type?: "success" | "error" } | null>(null);

  // Filtres Mécaniciens
  const [mechFilter, setMechFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
  const [mechSearch, setMechSearch] = useState("");
  const [reasonModal, setReasonModal] = useState<{
    id: string;
    name: string;
    action: "REJECT" | "DOCUMENTS_REQUIRED" | "SUSPEND";
    reason: string;
  } | null>(null);

  // Filtres Interventions & Carte Radar
  const [reqFilter, setReqFilter] = useState<"ALL" | "SEARCHING" | "ACCEPTED" | "COMPLETED" | "CANCELLED">("ALL");
  const [showRadarMap, setShowRadarMap] = useState<boolean>(false);

  // Réclamations : note admin inline
  const [complaintNoteMap, setComplaintNoteMap] = useState<Record<string, string>>({});

  const notify = (text: string, type: "success" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadSnapshot = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/admin", {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        notify(json.error || "Impossible de charger les données administrateur.", "error");
        return;
      }

      const snap = json.snapshot || {};
      const rawMechs = snap.mechanics || json.data || [];

      const mappedMechs: AdminMechanic[] = rawMechs.map((m: any) => {
        const interventions = Array.isArray(m.interventions) ? m.interventions : [];
        const paid = interventions
          .filter((i: any) => i.payment?.status === "COMPLETED")
          .reduce((acc: number, i: any) => acc + (i.payment?.amount || 0), 0);
        const comm = interventions
          .filter((i: any) => i.payment?.status === "COMPLETED")
          .reduce((acc: number, i: any) => acc + (i.payment?.commissionFee || 0), 0);

        return {
          id: m.id,
          userId: m.userId,
          name: `${m.user?.firstName || "Artisan"} ${m.user?.lastName || ""}`.trim(),
          phone: m.user?.phone || "",
          email: m.user?.email || null,
          businessName: m.businessName || "Atelier Mécanique",
          experience: m.experienceYears || 0,
          specialties: (() => {
            try {
              return JSON.parse(m.specialties || "[]");
            } catch {
              return m.specialties ? [m.specialties] : [];
            }
          })(),
          zone: m.interventionZone || "Cotonou, Bénin",
          isAvailable: Boolean(m.isAvailable),
          currentLatitude: m.currentLatitude,
          currentLongitude: m.currentLongitude,
          lastLocationUpdate: m.lastLocationUpdate,
          documents: Array.isArray(m.documents) ? m.documents : [],
          status: m.verificationStatus || "PENDING",
          rejectionReason: m.rejectionReason,
          ratingAverage: m.ratingAverage || 5.0,
          ratingCount: m.ratingCount || 0,
          interventionsCount: interventions.length,
          completedPaymentsTotal: paid,
          commissionTotal: comm,
        };
      });

      setMechanics(mappedMechs);
      setRequests(Array.isArray(snap.requests) ? snap.requests : []);
      setPayments(Array.isArray(snap.payments) ? snap.payments : []);
      setClients(Array.isArray(snap.clients) ? snap.clients : []);
      setReviews(Array.isArray(snap.reviews) ? snap.reviews : []);
      setComplaints(Array.isArray(snap.complaints) ? snap.complaints : []);

      if (snap.config) {
        if (typeof snap.config.commissionRate === "number") {
          setCommissionRate(snap.config.commissionRate);
        }
        if (snap.config.diagnosticFees) {
          setDiagnosticGrid({ ...DEFAULT_FEES, ...snap.config.diagnosticFees });
        }
      }
    } catch (e) {
      console.warn("Admin loadSnapshot error:", e);
      notify("Erreur réseau lors du chargement des données.", "error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  const callAdminAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      notify(json.error || "Erreur lors de l'action administrative.", "error");
      return null;
    }
    return json;
  };

  // Actions Mécaniciens
  const handleMechanicStatus = async (
    id: string,
    name: string,
    action: "APPROVE" | "REACTIVATE" | "REJECT" | "DOCUMENTS_REQUIRED" | "SUSPEND",
    reason?: string
  ) => {
    const res = await callAdminAction({
      mechanicProfileId: id,
      action,
      rejectionReason: reason,
    });
    if (res) {
      const label =
        action === "APPROVE"
          ? "approuvé"
          : action === "REACTIVATE"
          ? "réactivé"
          : action === "DOCUMENTS_REQUIRED"
          ? "mis en attente de complément"
          : action === "SUSPEND"
          ? "suspendu"
          : "refusé";
      notify(`Le dossier de ${name} a été ${label} en base SQLite.`);
      setReasonModal(null);
      await loadSnapshot();
    }
  };

  // Sauvegarde Grille Tarifaire en SQLite
  const handleSavePricing = async () => {
    const res = await callAdminAction({
      action: "UPDATE_PRICING",
      diagnosticFees: diagnosticGrid,
    });
    if (res) {
      notify("Grille officielle des frais de diagnostic enregistrée dans SQLite !");
    }
  };

  // Sauvegarde Commission en SQLite
  const handleSaveCommission = async () => {
    const res = await callAdminAction({
      action: "UPDATE_COMMISSION",
      commissionRate,
    });
    if (res) {
      notify(`Taux de commission ROVIA mis à jour à ${commissionRate}% dans SQLite !`);
    }
  };

  // Libérer / Annuler une demande
  const handleRequestAction = async (requestId: string, action: "CANCEL_REQUEST" | "RELEASE_REQUEST") => {
    const res = await callAdminAction({ action, requestId });
    if (res) {
      notify(
        action === "RELEASE_REQUEST"
          ? "Mission libérée et remise en recherche."
          : "Demande annulée par l'administration."
      );
      await loadSnapshot();
    }
  };

  // Activer / Suspendre un client
  const handleToggleClient = async (userId: string, currentActive: boolean, fullName: string) => {
    const res = await callAdminAction({
      action: "TOGGLE_CLIENT_ACTIVE",
      userId,
      isActive: !currentActive,
    });
    if (res) {
      notify(`Compte client ${fullName} ${!currentActive ? "réactivé" : "suspendu"}.`);
      await loadSnapshot();
    }
  };

  // Traiter une réclamation
  const handleUpdateComplaint = async (complaintId: string, complaintStatus: string) => {
    const res = await callAdminAction({
      action: "UPDATE_COMPLAINT",
      complaintId,
      complaintStatus,
      adminNote: complaintNoteMap[complaintId] ?? undefined,
    });
    if (res) {
      notify("Statut de la réclamation mis à jour.");
      await loadSnapshot();
    }
  };

  // Statistiques calculées depuis SQLite
  const pendingCount = mechanics.filter((m) => m.status === "PENDING" || m.status === "DOCUMENTS_REQUIRED").length;
  const approvedCount = mechanics.filter((m) => m.status === "APPROVED").length;
  const onlineGpsCount = mechanics.filter((m) => m.status === "APPROVED" && m.isAvailable).length;

  const activeRequestsCount = requests.filter((r) => r.status === "SEARCHING" || r.status === "ACCEPTED").length;
  const completedPayments = payments.filter((p) => p.status === "COMPLETED");
  const totalRevenue = completedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalCommission = completedPayments.reduce((sum, p) => sum + (p.commissionFee || 0), 0);
  const totalMechanicPayout = completedPayments.reduce((sum, p) => sum + (p.mechanicPayout || 0), 0);
  const cashTotal = completedPayments
    .filter((p) => p.paymentMethod === "CASH")
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const momoTotal = completedPayments
    .filter((p) => p.paymentMethod !== "CASH")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const filteredMechanics = mechanics.filter((m) => {
    if (mechFilter === "PENDING" && m.status !== "PENDING" && m.status !== "DOCUMENTS_REQUIRED" && m.status !== "IN_REVIEW") {
      return false;
    }
    if (mechFilter === "APPROVED" && m.status !== "APPROVED") return false;
    if (mechFilter === "REJECTED" && m.status !== "REJECTED" && m.status !== "SUSPENDED") return false;
    if (mechSearch.trim()) {
      const q = mechSearch.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.businessName.toLowerCase().includes(q) ||
        m.zone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredRequests = requests.filter((r) => {
    if (reqFilter === "ALL") return true;
    return r.status === reqFilter;
  });

  const openComplaintsCount = complaints.filter((c) => c.status === "OPEN" || c.status === "IN_INVESTIGATION").length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-4 lg:p-8 font-sans text-slate-900 max-w-7xl mx-auto">
      {/* HEADER */}
      <header className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-indigo-600 text-white rounded-xl shadow-sm">
              <Shield className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Administration Centrale ROVIA
              </h1>
              <p className="text-xs text-slate-500">
                Supervision Cotonou • Agréments, interventions en direct, tarifs officiels &amp; commissions
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={loadSnapshot}
            disabled={isLoading}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Actualiser</span>
          </button>
          <button
            onClick={onLogout}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </header>

      {/* NOTIFICATION TOAST */}
      {notification && (
        <div
          className={`mt-4 p-4 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            notification.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {notification.type === "error" ? (
            <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          )}
          <span>{notification.text}</span>
        </div>
      )}

      {/* STATS OVERVIEW (100% RÉELLES SQLITE) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Mécaniciens réseau
          </span>
          <p className="text-2xl font-black text-slate-900 mt-1">{mechanics.length}</p>
          <span className="text-[11px] font-semibold text-emerald-600 block mt-0.5">
            {approvedCount} agréés • {onlineGpsCount} GPS actif
          </span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Dossiers à valider
          </span>
          <p className="text-2xl font-black text-amber-500 mt-1">{pendingCount}</p>
          <span className="text-[11px] font-medium text-slate-500 block mt-0.5">
            Contrôle des pièces justificatives
          </span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Demandes &amp; Missions
          </span>
          <p className="text-2xl font-black text-[#247BCE] mt-1">{requests.length}</p>
          <span className="text-[11px] font-semibold text-slate-500 block mt-0.5">
            {activeRequestsCount} en cours sur Cotonou
          </span>
        </div>

        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Volume Diagnostics
          </span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            {totalRevenue.toLocaleString()} F
          </p>
          <span className="text-[11px] font-semibold text-slate-500 block mt-0.5">
            Commission ROVIA : {commissionRate}% ({totalCommission.toLocaleString()} F)
          </span>
        </div>
      </div>

      {/* NAVIGATION TABS */}
      <div className="flex overflow-x-auto no-scrollbar border-b border-slate-200 mt-8 gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab("mechanics")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
            activeTab === "mechanics"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Mécaniciens ({mechanics.length})</span>
          {pendingCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-amber-100 text-amber-800 font-black">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("interventions")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
            activeTab === "interventions"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Interventions &amp; Radar ({requests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("pricing")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
            activeTab === "pricing"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Tarifs officiels</span>
        </button>

        <button
          onClick={() => setActiveTab("finance")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
            activeTab === "finance"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Finance &amp; Commissions</span>
        </button>

        <button
          onClick={() => setActiveTab("clients")}
          className={`pb-3 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
            activeTab === "clients"
              ? "border-b-2 border-indigo-600 text-indigo-600 font-black"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Clients, Avis &amp; Litiges ({clients.length})</span>
          {openComplaintsCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-rose-100 text-rose-700 font-black">
              {openComplaintsCount}
            </span>
          )}
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: GESTION COMPLÈTE DES MÉCANICIENS                               */}
      {/* ===================================================================== */}
      {activeTab === "mechanics" && (
        <div className="mt-6 space-y-4">
          {/* Barre de filtres + recherche */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "ALL", label: `Tous (${mechanics.length})` },
                { key: "PENDING", label: `En attente (${pendingCount})` },
                { key: "APPROVED", label: `Agréés (${approvedCount})` },
                {
                  key: "REJECTED",
                  label: `Refusés / Suspendus (${mechanics.filter((m) => m.status === "REJECTED" || m.status === "SUSPENDED").length})`,
                },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setMechFilter(item.key as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    mechFilter === item.key
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={mechSearch}
                onChange={(e) => setMechSearch(e.target.value)}
                placeholder="Rechercher nom, téléphone, zone..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          {filteredMechanics.length === 0 ? (
            <div className="p-10 bg-white rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
              Aucun mécanicien ne correspond à ce filtre.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMechanics.map((mech) => (
                <div
                  key={mech.id}
                  className="p-5 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-black text-slate-900">{mech.name}</h3>
                        <span className="text-xs font-semibold text-slate-500">{mech.phone}</span>
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                            mech.status === "APPROVED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : mech.status === "PENDING" || mech.status === "DOCUMENTS_REQUIRED"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {mech.status === "APPROVED"
                            ? "Agréé ✓"
                            : mech.status === "PENDING"
                            ? "En attente"
                            : mech.status === "DOCUMENTS_REQUIRED"
                            ? "Pièces requises"
                            : mech.status === "SUSPENDED"
                            ? "Suspendu"
                            : "Refusé"}
                        </span>

                        {mech.status === "APPROVED" && (
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                              mech.isAvailable
                                ? "bg-blue-50 text-[#247BCE] border-blue-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            }`}
                          >
                            <Radio className="w-3 h-3" />
                            <span>{mech.isAvailable ? "GPS en ligne" : "Hors ligne"}</span>
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-bold text-slate-700">
                        {mech.businessName} • {mech.experience} ans d&apos;expérience • ★ {mech.ratingAverage.toFixed(1)} ({mech.interventionsCount} missions)
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>Zone : {mech.zone}</span>
                        {mech.lastLocationUpdate && (
                          <span className="text-slate-400">
                            • Dernier GPS : {new Date(mech.lastLocationUpdate).toLocaleTimeString("fr-FR")}
                          </span>
                        )}
                      </p>

                      {mech.specialties.length > 0 && (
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
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-indigo-600 font-bold">
                        {mech.documents.length === 0 ? (
                          <span className="text-slate-400 font-normal">Aucun document attaché</span>
                        ) : (
                          mech.documents.map((doc) => (
                            <span
                              key={doc.id}
                              className="inline-flex items-center gap-1 bg-indigo-50/70 px-2.5 py-1 rounded-lg border border-indigo-100"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{doc.type} : {doc.fileName}</span>
                            </span>
                          ))
                        )}
                      </div>

                      {mech.rejectionReason && (
                        <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 inline-block">
                          Motif enregistré : {mech.rejectionReason}
                        </p>
                      )}
                    </div>

                    {/* Boutons d'action selon statut */}
                    <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
                      {(mech.status === "PENDING" || mech.status === "DOCUMENTS_REQUIRED" || mech.status === "IN_REVIEW") && (
                        <>
                          <button
                            onClick={() =>
                              setReasonModal({
                                id: mech.id,
                                name: mech.name,
                                action: "DOCUMENTS_REQUIRED",
                                reason: "Merci de fournir une copie plus lisible de votre CIP/CNI.",
                              })
                            }
                            className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold rounded-xl transition cursor-pointer"
                          >
                            Complément
                          </button>
                          <button
                            onClick={() =>
                              setReasonModal({
                                id: mech.id,
                                name: mech.name,
                                action: "REJECT",
                                reason: "Dossier incomplet ou justificatif professionnel non conforme.",
                              })
                            }
                            className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl transition cursor-pointer"
                          >
                            Refuser
                          </button>
                          <button
                            onClick={() => handleMechanicStatus(mech.id, mech.name, "APPROVE")}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-xs transition cursor-pointer"
                          >
                            Approuver ✓
                          </button>
                        </>
                      )}

                      {mech.status === "APPROVED" && (
                        <button
                          onClick={() =>
                            setReasonModal({
                              id: mech.id,
                              name: mech.name,
                              action: "SUSPEND",
                              reason: "Suspension administrative temporaire pour contrôle qualité.",
                            })
                          }
                          className="px-3.5 py-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Suspendre</span>
                        </button>
                      )}

                      {(mech.status === "REJECTED" || mech.status === "SUSPENDED") && (
                        <button
                          onClick={() => handleMechanicStatus(mech.id, mech.name, "REACTIVATE")}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Réactiver / Approuver</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Saisie inline du motif de refus / complément / suspension */}
                  {reasonModal && reasonModal.id === mech.id && (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                      <label className="text-xs font-black text-slate-800 block">
                        Motif officiel transmis à {reasonModal.name} :
                      </label>
                      <input
                        type="text"
                        value={reasonModal.reason}
                        onChange={(e) => setReasonModal({ ...reasonModal, reason: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:border-indigo-600"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setReasonModal(null)}
                          className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={() =>
                            handleMechanicStatus(
                              reasonModal.id,
                              reasonModal.name,
                              reasonModal.action,
                              reasonModal.reason
                            )
                          }
                          className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl cursor-pointer"
                        >
                          Confirmer la décision
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: INTERVENTIONS & RADAR EN DIRECT (SQLITE)                       */}
      {/* ===================================================================== */}
      {activeTab === "interventions" && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "ALL", label: `Toutes (${requests.length})` },
                { key: "SEARCHING", label: `En recherche (${requests.filter((r) => r.status === "SEARCHING").length})` },
                { key: "ACCEPTED", label: `En cours (${requests.filter((r) => r.status === "ACCEPTED").length})` },
                { key: "COMPLETED", label: `Terminées (${requests.filter((r) => r.status === "COMPLETED").length})` },
                { key: "CANCELLED", label: `Annulées (${requests.filter((r) => r.status === "CANCELLED").length})` },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setReqFilter(item.key as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    reqFilter === item.key
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowRadarMap(!showRadarMap)}
              className="px-4 py-2 bg-[#247BCE] hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{showRadarMap ? "Masquer la carte Radar" : "Voir le Radar global Cotonou"}</span>
            </button>
          </div>

          {showRadarMap && (
            <div className="h-[380px] rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-white">
              <RoviaRealMap
                clientCoords={{ lat: 6.3685, lng: 2.4332 }}
                clientAddress="Centre supervision Cotonou"
                mechanics={mechanics
                  .filter((m) => m.status === "APPROVED" && m.currentLatitude && m.currentLongitude)
                  .map((m) => ({
                    id: m.id,
                    name: m.name,
                    businessName: m.businessName,
                    rating: m.ratingAverage,
                    lat: Number(m.currentLatitude),
                    lng: Number(m.currentLongitude),
                    distance: m.isAvailable ? "GPS actif" : "Hors ligne",
                    eta: "Cotonou",
                    isNearby: m.isAvailable,
                  }))}
                height="100%"
                interactive={false}
                showRoute={false}
              />
            </div>
          )}

          {filteredRequests.length === 0 ? (
            <div className="p-10 bg-white border border-slate-200 rounded-3xl text-center text-xs text-slate-500">
              Aucune demande enregistrée dans cette catégorie.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map((req) => {
                const clientFull = req.client?.user
                  ? `${req.client.user.firstName} ${req.client.user.lastName}`.trim()
                  : "Client ROVIA";
                const mechUser = req.intervention?.mechanic?.user;
                const mechFull = mechUser
                  ? `${mechUser.firstName} ${mechUser.lastName}`.trim()
                  : null;
                const paymentAmt = req.intervention?.payment?.amount;

                return (
                  <div
                    key={req.id}
                    className="p-5 bg-white border border-slate-200 rounded-3xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                            req.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : req.status === "ACCEPTED"
                              ? "bg-blue-50 text-[#247BCE] border-blue-200"
                              : req.status === "SEARCHING"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          {req.status}
                        </span>
                        <h3 className="text-sm font-black text-slate-900">{req.breakdownType}</h3>
                        <span className="text-[11px] text-slate-400">
                          {new Date(req.createdAt).toLocaleString("fr-FR")}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 font-medium">{req.description}</p>
                      <p className="text-[11px] text-slate-500">
                        Client : <strong>{clientFull}</strong> ({req.client?.user?.phone || "N/A"}) • Lieu :{" "}
                        <strong>{req.addressText || "Cotonou"}</strong>
                        {mechFull && (
                          <>
                            {" "}
                            • Mécanicien : <strong className="text-[#247BCE]">{mechFull}</strong>
                          </>
                        )}
                        {paymentAmt && (
                          <>
                            {" "}
                            • Encaissé : <strong className="text-emerald-700">{paymentAmt.toLocaleString()} FCFA</strong>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {req.status === "ACCEPTED" && (
                        <button
                          onClick={() => handleRequestAction(req.id, "RELEASE_REQUEST")}
                          className="px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold rounded-xl transition cursor-pointer"
                        >
                          Libérer la mission
                        </button>
                      )}
                      {(req.status === "SEARCHING" || req.status === "ACCEPTED") && (
                        <button
                          onClick={() => handleRequestAction(req.id, "CANCEL_REQUEST")}
                          className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl transition cursor-pointer"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: GRILLE OFFICIELLE DES TARIFS DE DIAGNOSTIC (SQLITE)            */}
      {/* ===================================================================== */}
      {activeTab === "pricing" && (
        <div className="mt-6 space-y-6">
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-emerald-600" />
                  <span>1. Politique de déplacement ROVIA</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ROVIA gère uniquement la mise en relation et les frais fixes de diagnostic sur place.
                </p>
              </div>
              <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 uppercase">
                Déplacement Offert
              </span>
            </div>

            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-900 block">Frais de déplacement appliqués au client :</span>
                <span className="text-[11px] text-emerald-700 font-medium">
                  Aucun frais kilométrique facturé. Seuls les frais officiels de diagnostic s&apos;appliquent.
                </span>
              </div>
              <span className="text-base font-black text-emerald-700 bg-white px-3 py-1 rounded-xl border border-emerald-200">
                0 FCFA
              </span>
            </div>
          </div>

          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Car className="w-4 h-4 text-[#F28A38]" />
                <span>2. Grille officielle des frais de diagnostic (Enregistrée en base SQLite)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Toute modification est immédiatement appliquée côté Client et côté Mécanicien.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {FEE_LABELS.map((item) => (
                <div key={item.key} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5">
                  <span className="font-bold text-slate-800 block">
                    {item.icon} {item.label}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={diagnosticGrid[item.key] ?? 0}
                      onChange={(e) =>
                        setDiagnosticGrid({ ...diagnosticGrid, [item.key]: Number(e.target.value) })
                      }
                      className="w-28 p-2 bg-white border border-slate-200 rounded-xl font-black text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                    <span className="font-bold text-slate-500">FCFA</span>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={handleSavePricing}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-sm transition cursor-pointer"
            >
              Enregistrer la grille tarifaire en base SQLite
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: FINANCE & COMMISSIONS RÉELLES (SQLITE)                         */}
      {/* ===================================================================== */}
      {activeTab === "finance" && (
        <div className="mt-6 space-y-6">
          {/* KPIs financiers */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white border border-slate-200 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Total encaissé</span>
              <p className="text-xl font-black text-slate-900 mt-1">{totalRevenue.toLocaleString()} FCFA</p>
              <span className="text-[11px] text-slate-500">{completedPayments.length} diagnostic(s) payés</span>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Commission ROVIA</span>
              <p className="text-xl font-black text-indigo-600 mt-1">{totalCommission.toLocaleString()} FCFA</p>
              <span className="text-[11px] text-slate-500">Taux actuel : {commissionRate}%</span>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Part nette mécaniciens</span>
              <p className="text-xl font-black text-emerald-600 mt-1">{totalMechanicPayout.toLocaleString()} FCFA</p>
              <span className="text-[11px] text-slate-500">Reversements ateliers</span>
            </div>

            <div className="p-4 bg-white border border-slate-200 rounded-2xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase block">Espèces vs Mobile Money</span>
              <p className="text-sm font-black text-slate-900 mt-1.5">
                💵 {cashTotal.toLocaleString()} F • 📱 {momoTotal.toLocaleString()} F
              </p>
              <span className="text-[11px] text-slate-500">Répartition par canal</span>
            </div>
          </div>

          {/* Configuration taux de commission */}
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
            <h2 className="text-xs font-black text-slate-500 uppercase tracking-wider">
              Taux de commission plateforme (Persisté en base SQLite)
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                min={0}
                max={50}
                value={commissionRate}
                onChange={(e) => setCommissionRate(Number(e.target.value))}
                className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-900 focus:outline-none focus:border-indigo-600 w-28"
              />
              <span className="text-sm font-bold text-slate-600">%</span>
              <button
                onClick={handleSaveCommission}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Enregistrer commission
              </button>
            </div>
          </div>

          {/* Bilan par mécanicien + Journal paiements */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Performance par mécanicien
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {mechanics.map((m) => (
                  <div key={m.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <strong className="text-slate-900 block">{m.name}</strong>
                      <span className="text-[11px] text-slate-500">{m.interventionsCount} intervention(s)</span>
                    </div>
                    <div className="text-right">
                      <strong className="text-slate-900 block">
                        {m.completedPaymentsTotal.toLocaleString()} F
                      </strong>
                      <span className="text-[11px] text-indigo-600 font-semibold">
                        Comm. : {m.commissionTotal.toLocaleString()} F
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Derniers règlements enregistrés ({payments.length})
              </h3>
              {payments.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">Aucun paiement enregistré en base pour le moment.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto">
                  {payments.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <strong className="text-slate-900 block">
                          {p.intervention?.mechanic?.user
                            ? `${p.intervention.mechanic.user.firstName} ${p.intervention.mechanic.user.lastName}`
                            : "Mécanicien"}
                        </strong>
                        <span className="text-[11px] text-slate-500">
                          {p.paymentMethod} • {new Date(p.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                      <div className="text-right">
                        <strong className="text-emerald-700 block">
                          {(p.amount || 0).toLocaleString()} FCFA
                        </strong>
                        <span className="text-[10px] font-bold text-slate-400">{p.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: CLIENTS, AVIS & RÉCLAMATIONS (SQLITE)                          */}
      {/* ===================================================================== */}
      {activeTab === "clients" && (
        <div className="mt-6 space-y-6">
          {/* Liste des clients */}
          <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-4">
            <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Comptes Clients enregistrés ({clients.length})
            </h2>
            {clients.length === 0 ? (
              <p className="text-xs text-slate-500">Aucun client enregistré.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {clients.map((c) => {
                  const fullName = c.user ? `${c.user.firstName} ${c.user.lastName}`.trim() : "Client";
                  const active = c.user?.isActive !== false;
                  return (
                    <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <strong className="text-xs font-black text-slate-900">{fullName}</strong>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {active ? "Actif" : "Suspendu"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {c.user?.phone} {c.user?.email ? `• ${c.user.email}` : ""} • {c.requests?.length || 0} demande(s)
                        </p>
                      </div>

                      {c.user?.id && (
                        <button
                          onClick={() => handleToggleClient(c.user.id, active, fullName)}
                          className={`px-3.5 py-1.5 text-xs font-bold rounded-xl border transition cursor-pointer self-start sm:self-auto ${
                            active
                              ? "bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border-slate-200"
                              : "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                          }`}
                        >
                          {active ? "Suspendre le compte" : "Réactiver le compte"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Avis clients */}
            <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500" />
                <span>Derniers avis clients ({reviews.length})</span>
              </h3>
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-400">Aucun avis client enregistré pour le moment.</p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1 text-xs">
                      <div className="flex justify-between items-center">
                        <strong className="text-slate-900">
                          {rev.client?.user ? `${rev.client.user.firstName} ${rev.client.user.lastName}` : "Client"} →{" "}
                          {rev.mechanic?.user ? `${rev.mechanic.user.firstName} ${rev.mechanic.user.lastName}` : "Mécanicien"}
                        </strong>
                        <span className="font-black text-amber-500">★ {rev.rating}/5</span>
                      </div>
                      {rev.comment && <p className="text-slate-600 italic">&laquo; {rev.comment} &raquo;</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Réclamations */}
            <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-xs space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquareWarning className="w-4 h-4 text-rose-500" />
                <span>Réclamations &amp; Litiges ({complaints.length})</span>
              </h3>
              {complaints.length === 0 ? (
                <p className="text-xs text-slate-400">Aucune réclamation ouverte sur la plateforme.</p>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {complaints.map((comp) => (
                    <div key={comp.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                      <div className="flex justify-between items-center">
                        <strong className="text-slate-900">{comp.subject}</strong>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          {comp.status}
                        </span>
                      </div>
                      <p className="text-slate-600">{comp.description}</p>
                      <input
                        type="text"
                        placeholder="Note administrative..."
                        value={complaintNoteMap[comp.id] ?? comp.adminNote ?? ""}
                        onChange={(e) =>
                          setComplaintNoteMap({ ...complaintNoteMap, [comp.id]: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateComplaint(comp.id, "IN_INVESTIGATION")}
                          className="px-2.5 py-1 bg-amber-100 text-amber-800 font-bold rounded-lg cursor-pointer"
                        >
                          En enquête
                        </button>
                        <button
                          onClick={() => handleUpdateComplaint(comp.id, "RESOLVED")}
                          className="px-2.5 py-1 bg-emerald-600 text-white font-bold rounded-lg cursor-pointer"
                        >
                          Résoudre
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
