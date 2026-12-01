"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  Shield,
  CheckCircle2,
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
  LayoutDashboard,
  ChevronRight,
  Menu,
  X,
  Eye,
  Download,
  TrendingUp,
  Clock,
  FileSpreadsheet,
  FolderArchive,
  Calendar,
  Lock,
  Unlock,
  History,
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

interface AdminDoc {
  id: string;
  type: string;
  fileName: string;
  fileUrl: string;
  status: string;
  comment?: string | null;
}

interface AdminVerification {
  id: string;
  previousStatus: string;
  newStatus: string;
  decisionNote?: string | null;
  createdAt: string;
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
  documents: AdminDoc[];
  status: "PENDING" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "DOCUMENTS_REQUIRED" | "SUSPENDED";
  rejectionReason?: string | null;
  suspensionType?: string | null;
  suspendedUntil?: string | null;
  suspensionDurationLabel?: string | null;
  createdAt?: string | null;
  approvedAt?: string | null;
  verifications: AdminVerification[];
  ratingAverage: number;
  ratingCount: number;
  interventionsCount: number;
  completedPaymentsTotal: number;
  commissionTotal: number;
}

type AdminSection =
  | "overview"
  | "mechanics"
  | "info-meca"
  | "suspensions"
  | "interventions"
  | "pricing"
  | "finance"
  | "clients";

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

const SECTION_META: Record<AdminSection, { title: string; subtitle: string }> = {
  overview: {
    title: "Vue d'ensemble des opérations",
    subtitle: "Indicateurs temps réel, courbe d'activité et supervision Cotonou",
  },
  mechanics: {
    title: "Mécaniciens, Agréments & Documents",
    subtitle: "Consultation, archivage et contrôle pièce par pièce des justificatifs",
  },
  "info-meca": {
    title: "Info-Méca • Dossiers & Archives",
    subtitle: "Annuaire complet des mécaniciens : fiches détaillées, historique et reconsultation des pièces",
  },
  suspensions: {
    title: "Suspensions & Blocages",
    subtitle: "Sanctions temporaires (jours/mois), blocages définitifs et déverrouillage anticipé",
  },
  interventions: {
    title: "Interventions & Radar Cotonou",
    subtitle: "Suivi en direct des demandes clients et déblocage opérationnel",
  },
  pricing: {
    title: "Grille tarifaire officielle",
    subtitle: "Tarifs fixes de diagnostic par catégorie (déplacement offert 0 FCFA)",
  },
  finance: {
    title: "Finance, Commissions & Export",
    subtitle: "Suivi des encaissements diagnostics, reversements et taux plateforme",
  },
  clients: {
    title: "Clients, Avis & Réclamations",
    subtitle: "Annuaire clients, évaluations qualité et gestion des litiges",
  },
};

function getDocUrl(doc: AdminDoc, download: boolean = false): string {
  const base = doc.fileUrl && doc.fileUrl.startsWith("/api/documents/")
    ? doc.fileUrl
    : `/api/documents/${doc.id}`;
  if (!download) return base;
  return base.includes("?") ? `${base}&download=1` : `${base}?download=1`;
}

function isImageFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".webp");
}

export default function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [livePolling, setLivePolling] = useState<boolean>(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>("");

  const [mechanics, setMechanics] = useState<AdminMechanic[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);

  const [commissionRate, setCommissionRate] = useState<number>(15);
  const [diagnosticGrid, setDiagnosticGrid] = useState<Record<string, number>>(DEFAULT_FEES);
  const [notification, setNotification] = useState<{ text: string; type?: "success" | "error" } | null>(null);

  // Filtres & Modals
  const [mechFilter, setMechFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
  const [mechSearch, setMechSearch] = useState("");
  const [reasonModal, setReasonModal] = useState<{
    id: string;
    name: string;
    action: "REJECT" | "DOCUMENTS_REQUIRED" | "SUSPEND";
    reason: string;
  } | null>(null);

  // Visionneuse de document & rejet individuel avec motif
  const [viewerDoc, setViewerDoc] = useState<{
    mechanicId: string;
    mechanicName: string;
    doc: AdminDoc;
  } | null>(null);
  const [docRejectReason, setDocRejectReason] = useState<string>(
    "Document illisible ou expiré. Merci de téléverser une copie nette."
  );

  const [reqFilter, setReqFilter] = useState<"ALL" | "SEARCHING" | "ACCEPTED" | "COMPLETED" | "CANCELLED">("ALL");
  const [showRadarMap, setShowRadarMap] = useState<boolean>(true);
  const [clientSearch, setClientSearch] = useState("");
  const [complaintNoteMap, setComplaintNoteMap] = useState<Record<string, string>>({});
  const [chartMode, setChartMode] = useState<"requests" | "revenue">("requests");

  // Info-Méca (fiches complètes & reconsultation des documents)
  const [infoSearch, setInfoSearch] = useState("");
  const [selectedInfoMechId, setSelectedInfoMechId] = useState<string | null>(null);

  // Suspensions & Blocages (temporaires jours/mois ou définitifs)
  const [suspendTargetId, setSuspendTargetId] = useState<string>("");
  const [suspendMode, setSuspendMode] = useState<"TEMPORARY" | "PERMANENT">("TEMPORARY");
  const [suspendDurationValue, setSuspendDurationValue] = useState<number>(7);
  const [suspendDurationUnit, setSuspendDurationUnit] = useState<"DAYS" | "MONTHS">("DAYS");
  const [suspendReason, setSuspendReason] = useState<string>("");
  const [suspensionsSearch, setSuspensionsSearch] = useState<string>("");

  const notify = (text: string, type: "success" | "error" = "success") => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadSnapshot = useCallback(async (silent: boolean = false) => {
    try {
      if (!silent) setIsLoading(true);
      const res = await fetch("/api/admin", {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (!silent) notify(json.error || "Impossible de charger les données administrateur.", "error");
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
          suspensionType: m.suspensionType || null,
          suspendedUntil: m.suspendedUntil || null,
          suspensionDurationLabel: m.suspensionDurationLabel || null,
          createdAt: m.createdAt || null,
          approvedAt: m.approvedAt || null,
          verifications: Array.isArray(m.verifications) ? m.verifications : [],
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

      if (snap.config && !silent) {
        if (typeof snap.config.commissionRate === "number") {
          setCommissionRate(snap.config.commissionRate);
        }
        if (snap.config.diagnosticFees) {
          setDiagnosticGrid({ ...DEFAULT_FEES, ...snap.config.diagnosticFees });
        }
      }
      setLastUpdatedAt(new Date().toLocaleTimeString("fr-FR"));
    } catch (e) {
      console.warn("Admin loadSnapshot error:", e);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot(false);
  }, [loadSnapshot]);

  // Actualisation temps réel toutes les 5 secondes
  useEffect(() => {
    if (!livePolling) return;
    const interval = setInterval(() => {
      loadSnapshot(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [livePolling, loadSnapshot]);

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

  const handleMechanicStatus = async (
    id: string,
    name: string,
    action: "APPROVE" | "REACTIVATE" | "REJECT" | "DOCUMENTS_REQUIRED" | "SUSPEND",
    reason?: string,
    suspensionOptions?: {
      suspensionType: "TEMPORARY" | "PERMANENT";
      durationValue?: number;
      durationUnit?: "DAYS" | "MONTHS";
    }
  ) => {
    const res = await callAdminAction({
      mechanicProfileId: id,
      action,
      rejectionReason: reason,
      ...(suspensionOptions || {}),
    });
    if (res) {
      const label =
        action === "APPROVE"
          ? "approuvé"
          : action === "REACTIVATE"
          ? "débloqué / réactivé"
          : action === "DOCUMENTS_REQUIRED"
          ? "mis en attente de complément"
          : action === "SUSPEND"
          ? suspensionOptions?.suspensionType === "PERMANENT"
            ? "bloqué définitivement"
            : "suspendu temporairement"
          : "refusé";
      notify(`Le dossier de ${name} a été ${label}.`);
      setReasonModal(null);
      await loadSnapshot(true);
      return true;
    }
    return false;
  };

  const handleApplySuspension = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = mechanics.find((m) => m.id === suspendTargetId);
    if (!target) {
      notify("Veuillez sélectionner un mécanicien à sanctionner.", "error");
      return;
    }
    const cleanReason =
      suspendReason.trim() ||
      (suspendMode === "PERMANENT"
        ? "Blocage administratif définitif suite à manquement grave."
        : "Suspension administrative temporaire pour contrôle qualité.");

    const ok = await handleMechanicStatus(target.id, target.name, "SUSPEND", cleanReason, {
      suspensionType: suspendMode,
      durationValue: suspendMode === "TEMPORARY" ? Math.max(1, suspendDurationValue) : undefined,
      durationUnit: suspendMode === "TEMPORARY" ? suspendDurationUnit : undefined,
    });
    if (ok) {
      setSuspendReason("");
      setSuspendTargetId("");
    }
  };

  const handleReviewDocument = async (
    docId: string,
    docStatus: "VALIDATED" | "REJECTED",
    comment?: string
  ) => {
    const res = await callAdminAction({
      action: "REVIEW_DOCUMENT",
      documentId: docId,
      docStatus,
      comment,
    });
    if (res) {
      notify(
        docStatus === "VALIDATED"
          ? "Document validé dans le dossier."
          : "Document rejeté : le mécanicien a reçu le motif et peut le remplacer."
      );
      setViewerDoc(null);
      await loadSnapshot(true);
    }
  };

  const handleSavePricing = async () => {
    const res = await callAdminAction({
      action: "UPDATE_PRICING",
      diagnosticFees: diagnosticGrid,
    });
    if (res) notify("Grille officielle enregistrée dans SQLite.");
  };

  const handleSaveCommission = async () => {
    const res = await callAdminAction({
      action: "UPDATE_COMMISSION",
      commissionRate,
    });
    if (res) notify(`Taux de commission mis à jour à ${commissionRate}%.`);
  };

  const handleRequestAction = async (requestId: string, action: "CANCEL_REQUEST" | "RELEASE_REQUEST") => {
    const res = await callAdminAction({ action, requestId });
    if (res) {
      notify(action === "RELEASE_REQUEST" ? "Mission libérée." : "Demande annulée.");
      await loadSnapshot(true);
    }
  };

  const handleToggleClient = async (userId: string, currentActive: boolean, fullName: string) => {
    const res = await callAdminAction({
      action: "TOGGLE_CLIENT_ACTIVE",
      userId,
      isActive: !currentActive,
    });
    if (res) {
      notify(`Compte client ${fullName} ${!currentActive ? "réactivé" : "suspendu"}.`);
      await loadSnapshot(true);
    }
  };

  const handleUpdateComplaint = async (complaintId: string, complaintStatus: string) => {
    const res = await callAdminAction({
      action: "UPDATE_COMPLAINT",
      complaintId,
      complaintStatus,
      adminNote: complaintNoteMap[complaintId] ?? undefined,
    });
    if (res) {
      notify("Statut de la réclamation mis à jour.");
      await loadSnapshot(true);
    }
  };

  const handleExportPaymentsCsv = () => {
    const rows = [
      ["Date", "Mécanicien", "Client", "Méthode", "Montant (FCFA)", "Commission (FCFA)", "Net Atelier (FCFA)", "Statut"],
      ...payments.map((p) => [
        new Date(p.createdAt).toLocaleDateString("fr-FR"),
        p.intervention?.mechanic?.user
          ? `${p.intervention.mechanic.user.firstName} ${p.intervention.mechanic.user.lastName}`
          : "N/A",
        p.intervention?.request?.client?.user
          ? `${p.intervention.request.client.user.firstName} ${p.intervention.request.client.user.lastName}`
          : "N/A",
        p.paymentMethod,
        String(p.amount || 0),
        String(p.commissionFee || 0),
        String(p.mechanicPayout || 0),
        p.status,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rovia_finances_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // KPIs calculés
  const pendingMechanics = mechanics.filter(
    (m) => m.status === "PENDING" || m.status === "DOCUMENTS_REQUIRED" || m.status === "IN_REVIEW"
  );
  const pendingCount = pendingMechanics.length;
  const approvedCount = mechanics.filter((m) => m.status === "APPROVED").length;
  const onlineGpsCount = mechanics.filter((m) => m.status === "APPROVED" && m.isAvailable).length;

  const searchingCount = requests.filter((r) => r.status === "SEARCHING").length;
  const acceptedCount = requests.filter((r) => r.status === "ACCEPTED").length;
  const completedCount = requests.filter((r) => r.status === "COMPLETED").length;
  const cancelledCount = requests.filter((r) => r.status === "CANCELLED").length;
  const activeRequestsCount = searchingCount + acceptedCount;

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
  const openComplaintsCount = complaints.filter(
    (c) => c.status === "OPEN" || c.status === "IN_INVESTIGATION"
  ).length;

  // Données graphe temps réel sur 7 derniers jours (depuis SQLite requests & payments)
  const chartSeries = useMemo(() => {
    const days: Array<{ key: string; label: string; requestsCount: number; revenue: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit" });
      days.push({ key, label, requestsCount: 0, revenue: 0 });
    }
    requests.forEach((r) => {
      const key = new Date(r.createdAt).toISOString().slice(0, 10);
      const slot = days.find((d) => d.key === key);
      if (slot) slot.requestsCount += 1;
    });
    completedPayments.forEach((p) => {
      const key = new Date(p.createdAt).toISOString().slice(0, 10);
      const slot = days.find((d) => d.key === key);
      if (slot) slot.revenue += p.amount || 0;
    });
    return days;
  }, [requests, completedPayments]);

  const maxChartValue = Math.max(
    1,
    ...chartSeries.map((d) => (chartMode === "requests" ? d.requestsCount : d.revenue))
  );

  // Répartition par catégorie d'engin
  const categoryStats = useMemo(() => {
    const counts: Record<string, number> = { Voiture: 0, Moto: 0, Camion: 0, Autre: 0 };
    requests.forEach((r) => {
      const text = `${r.breakdownType || ""} ${r.description || ""}`.toLowerCase();
      if (text.includes("moto") || text.includes("tricycle")) counts.Moto += 1;
      else if (text.includes("camion") || text.includes("tracteur") || text.includes("chantier")) counts.Camion += 1;
      else if (text.includes("voiture") || text.includes("corolla") || text.includes("peugeot")) counts.Voiture += 1;
      else counts.Autre += 1;
    });
    return counts;
  }, [requests]);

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

  const filteredClients = clients.filter((c) => {
    if (!clientSearch.trim()) return true;
    const q = clientSearch.toLowerCase();
    const fullName = `${c.user?.firstName || ""} ${c.user?.lastName || ""}`.toLowerCase();
    return fullName.includes(q) || (c.user?.phone || "").toLowerCase().includes(q);
  });

  const suspendedCount = mechanics.filter((m) => m.status === "SUSPENDED").length;

  const infoFilteredMechanics = mechanics.filter((m) => {
    if (!infoSearch.trim()) return true;
    const q = infoSearch.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      m.businessName.toLowerCase().includes(q) ||
      m.zone.toLowerCase().includes(q) ||
      m.specialties.some((s) => s.toLowerCase().includes(q))
    );
  });

  const selectedInfoMech =
    mechanics.find((m) => m.id === selectedInfoMechId) || infoFilteredMechanics[0] || mechanics[0] || null;

  const suspendedMechanics = mechanics.filter((m) => {
    if (m.status !== "SUSPENDED") return false;
    if (!suspensionsSearch.trim()) return true;
    const q = suspensionsSearch.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      m.businessName.toLowerCase().includes(q) ||
      (m.rejectionReason || "").toLowerCase().includes(q)
    );
  });

  const navItems: Array<{
    key: AdminSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeColor?: string;
  }> = [
    { key: "overview", label: "Vue d'ensemble", icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      key: "mechanics",
      label: "Mécaniciens",
      icon: <Wrench className="w-4 h-4" />,
      badge: pendingCount > 0 ? pendingCount : undefined,
      badgeColor: "bg-amber-500 text-slate-950",
    },
    {
      key: "info-meca",
      label: "Info-Méca",
      icon: <FolderArchive className="w-4 h-4" />,
      badge: mechanics.length > 0 ? mechanics.length : undefined,
      badgeColor: "bg-slate-700 text-slate-200",
    },
    {
      key: "suspensions",
      label: "Suspensions & Blocages",
      icon: <Ban className="w-4 h-4" />,
      badge: suspendedCount > 0 ? suspendedCount : undefined,
      badgeColor: "bg-rose-500 text-white",
    },
    {
      key: "interventions",
      label: "Interventions & Radar",
      icon: <Activity className="w-4 h-4" />,
      badge: activeRequestsCount > 0 ? activeRequestsCount : undefined,
      badgeColor: "bg-[#247BCE] text-white",
    },
    { key: "pricing", label: "Tarifs officiels", icon: <SlidersHorizontal className="w-4 h-4" /> },
    { key: "finance", label: "Finance & Revenus", icon: <DollarSign className="w-4 h-4" /> },
    {
      key: "clients",
      label: "Clients & Litiges",
      icon: <Users className="w-4 h-4" />,
      badge: openComplaintsCount > 0 ? openComplaintsCount : undefined,
      badgeColor: "bg-rose-500 text-white",
    },
  ];

  const selectSection = (sec: AdminSection) => {
    setActiveTab(sec);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row font-sans">
      {/* ===================================================================== */}
      {/* SIDEBAR LATÉRALE FIXE (COCKPIT OPÉRATIONNEL)                          */}
      {/* ===================================================================== */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0F172A] text-white border-r border-slate-800 z-30">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-black tracking-wide block leading-none">ROVIA OPS</span>
            <span className="text-[10px] text-slate-400 font-medium">Console Direction</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => selectSection(item.key)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className={`px-2 py-0.5 text-[10px] font-black rounded-full ${item.badgeColor || "bg-slate-700 text-white"}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${livePolling ? "bg-emerald-400 animate-pulse" : "bg-slate-400"}`} />
              <span className="text-[11px] font-bold text-slate-200">Cotonou • SQLite Live</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {onlineGpsCount} GPS actif • {lastUpdatedAt || "Sync..."}
            </p>
          </div>

          <button
            onClick={onLogout}
            className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Déconnexion Admin</span>
          </button>
        </div>
      </aside>

      {/* DRAWER MOBILE */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 bg-[#0F172A] text-white flex flex-col h-full z-10 p-4 justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-sm font-black">ROVIA OPS</span>
                <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-slate-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => selectSection(item.key)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold ${
                      activeTab === item.key ? "bg-indigo-600 text-white" : "text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className={`px-2 py-0.5 text-[10px] font-black rounded-full ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={onLogout}
              className="w-full py-2.5 rounded-xl bg-white/10 text-xs font-bold text-slate-200 flex items-center justify-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* CONTENU PRINCIPAL                                                     */}
      {/* ===================================================================== */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">
                {SECTION_META[activeTab].title}
              </h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {SECTION_META[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setLivePolling(!livePolling)}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold cursor-pointer transition ${
                livePolling
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-slate-100 border-slate-200 text-slate-500"
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${livePolling ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
              <span>{livePolling ? "Temps réel : ON (5s)" : "Temps réel : PAUSE"}</span>
            </button>
            <button
              onClick={() => loadSnapshot(false)}
              disabled={isLoading}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-8 space-y-6 max-w-6xl w-full mx-auto">
          {notification && (
            <div
              className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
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

          {/* ================================================================= */}
          {/* SECTION 0 : VUE D'ENSEMBLE DÉTAILLÉE + GRAPHE TEMPS RÉEL          */}
          {/* ================================================================= */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* 4 KPIs principaux */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Mécaniciens agréés
                  </span>
                  <p className="text-2xl font-black text-slate-900">
                    {approvedCount} <span className="text-xs font-bold text-slate-400">/ {mechanics.length}</span>
                  </p>
                  <span className="text-[11px] font-semibold text-emerald-600 block">
                    {onlineGpsCount} connecté(s) GPS
                  </span>
                </div>

                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Dossiers à contrôler
                  </span>
                  <p className="text-2xl font-black text-amber-500">{pendingCount}</p>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Pièces justificatives en attente
                  </span>
                </div>

                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Demandes actives
                  </span>
                  <p className="text-2xl font-black text-[#247BCE]">{activeRequestsCount}</p>
                  <span className="text-[11px] font-medium text-slate-500 block">
                    {completedCount} terminée(s) • {requests.length} total
                  </span>
                </div>

                <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Revenus Diagnostics
                  </span>
                  <p className="text-2xl font-black text-emerald-600">{totalRevenue.toLocaleString()} F</p>
                  <span className="text-[11px] font-semibold text-indigo-600 block">
                    Commission ({commissionRate}%) : {totalCommission.toLocaleString()} F
                  </span>
                </div>
              </div>

              {/* GRAPHE TEMPS RÉEL + RÉPARTITION OPÉRATIONNELLE */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Graphe temps réel sur 7 jours */}
                <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 flex flex-col justify-between space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-indigo-600" />
                        <span>Activité temps réel (7 derniers jours)</span>
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Calculé en direct depuis SQLite • Dernière synchro : {lastUpdatedAt || "En cours..."}
                      </p>
                    </div>

                    <div className="flex bg-slate-100 p-1 rounded-xl gap-1 self-start sm:self-auto">
                      <button
                        onClick={() => setChartMode("requests")}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                          chartMode === "requests" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                        }`}
                      >
                        Missions
                      </button>
                      <button
                        onClick={() => setChartMode("revenue")}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                          chartMode === "revenue" ? "bg-white text-emerald-700 shadow-2xs" : "text-slate-500"
                        }`}
                      >
                        Revenus (F)
                      </button>
                    </div>
                  </div>

                  {/* Graphe SVG Barres + Courbe */}
                  <div className="w-full pt-2">
                    <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 border-b border-slate-200 pb-2 px-1">
                      {chartSeries.map((day) => {
                        const val = chartMode === "requests" ? day.requestsCount : day.revenue;
                        const pct = Math.max(6, Math.round((val / maxChartValue) * 100));
                        return (
                          <div key={day.key} className="flex flex-col items-center justify-end h-full group">
                            <span className="text-[10px] font-black text-slate-700 mb-1.5">
                              {chartMode === "requests" ? val : val > 0 ? `${(val / 1000).toFixed(1)}k` : "0"}
                            </span>
                            <div className="w-full max-w-[38px] flex-1 flex items-end">
                              <div
                                style={{ height: `${pct}%` }}
                                className={`w-full rounded-t-xl transition-all duration-500 ${
                                  chartMode === "requests"
                                    ? "bg-gradient-to-t from-indigo-600 to-[#247BCE] group-hover:from-indigo-700"
                                    : "bg-gradient-to-t from-emerald-600 to-emerald-400"
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-7 gap-2 sm:gap-4 pt-2 text-center">
                      {chartSeries.map((day) => (
                        <span key={day.key} className="text-[10px] font-semibold text-slate-500 capitalize">
                          {day.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Répartition statuts & catégories */}
                <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
                  <div className="space-y-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Répartition des demandes
                    </h3>
                    {[
                      { label: "En recherche", count: searchingCount, color: "bg-amber-500" },
                      { label: "En intervention", count: acceptedCount, color: "bg-[#247BCE]" },
                      { label: "Terminées", count: completedCount, color: "bg-emerald-500" },
                      { label: "Annulées", count: cancelledCount, color: "bg-slate-400" },
                    ].map((row) => {
                      const pct = requests.length > 0 ? Math.round((row.count / requests.length) * 100) : 0;
                      return (
                        <div key={row.label} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="font-semibold text-slate-700">{row.label}</span>
                            <span className="font-black text-slate-900">
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${row.color}`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Engins pris en charge
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {Object.entries(categoryStats).map(([cat, count]) => (
                        <div key={cat} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
                          <span className="font-semibold text-slate-600">{cat}</span>
                          <strong className="text-slate-900">{count}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Validations prioritaires + Radar GPS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Validations &amp; pièces en attente ({pendingCount})
                    </h2>
                    <button
                      onClick={() => selectSection("mechanics")}
                      className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>Gérer</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {pendingMechanics.length === 0 ? (
                    <div className="py-8 text-center space-y-1">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                      <p className="text-xs font-bold text-slate-700">Aucun dossier en attente</p>
                      <p className="text-[11px] text-slate-400">Tous les dossiers mécaniciens sont à jour.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingMechanics.slice(0, 4).map((m) => (
                        <div key={m.id} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <strong className="text-xs font-black text-slate-900 block">{m.name}</strong>
                              <span className="text-[11px] text-slate-500">{m.businessName} • {m.phone}</span>
                            </div>
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                              {m.status}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleMechanicStatus(m.id, m.name, "APPROVE")}
                              className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black rounded-xl cursor-pointer"
                            >
                              Approuver
                            </button>
                            <button
                              onClick={() => selectSection("mechanics")}
                              className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-[11px] font-bold rounded-xl cursor-pointer"
                            >
                              Consulter docs ({m.documents.length})
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <MapIcon className="w-4 h-4 text-[#247BCE]" />
                      <span>Radar GPS Cotonou en direct</span>
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      {onlineGpsCount} mécanicien(s) GPS actif
                    </span>
                  </div>
                  <div className="h-[340px] rounded-2xl overflow-hidden border border-slate-200">
                    <RoviaRealMap
                      clientCoords={{ lat: 6.3685, lng: 2.4332 }}
                      clientAddress="Centre Cotonou"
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
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 1 : MÉCANICIENS & CONSULTATION / REJET DES DOCUMENTS      */}
          {/* ================================================================= */}
          {activeTab === "mechanics" && (
            <div className="space-y-4">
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
                <div className="space-y-4">
                  {filteredMechanics.map((mech) => (
                    <div
                      key={mech.id}
                      className="p-5 sm:p-6 bg-white border border-slate-200 rounded-3xl shadow-2xs space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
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
                                ? "Document rejeté"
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
                        </div>

                        <div className="flex flex-wrap items-center gap-2 self-start">
                          {(mech.status === "PENDING" || mech.status === "DOCUMENTS_REQUIRED" || mech.status === "IN_REVIEW") && (
                            <>
                              <button
                                onClick={() =>
                                  setReasonModal({
                                    id: mech.id,
                                    name: mech.name,
                                    action: "REJECT",
                                    reason: "Dossier non conforme aux critères ROVIA.",
                                  })
                                }
                                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl transition cursor-pointer"
                              >
                                Refuser dossier
                              </button>
                              <button
                                onClick={() => handleMechanicStatus(mech.id, mech.name, "APPROVE")}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-xs transition cursor-pointer"
                              >
                                Approuver le compte ✓
                              </button>
                            </>
                          )}

                          {mech.status === "APPROVED" && (
                            <button
                              onClick={() => {
                                setSuspendTargetId(mech.id);
                                selectSection("suspensions");
                              }}
                              className="px-3.5 py-2 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Suspendre / Bloquer</span>
                            </button>
                          )}

                          {(mech.status === "REJECTED" || mech.status === "SUSPENDED") && (
                            <button
                              onClick={() => handleMechanicStatus(mech.id, mech.name, "REACTIVATE")}
                              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{mech.status === "SUSPENDED" ? "Débloquer" : "Réactiver / Approuver"}</span>
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setSelectedInfoMechId(mech.id);
                              selectSection("info-meca");
                            }}
                            className="px-3 py-2 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <FolderArchive className="w-3.5 h-3.5" />
                            <span>Info-Méca</span>
                          </button>
                        </div>
                      </div>

                      {/* PIÈCES JUSTIFICATIVES CONSULTABLES, ENREGISTRABLES ET REJETABLES INDIVIDUELLEMENT */}
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                          Pièces justificatives ({mech.documents.length}) — Consulter, enregistrer ou rejeter un document
                        </span>
                        {mech.documents.length === 0 ? (
                          <p className="text-xs text-slate-400">Aucun document joint à ce dossier.</p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            {mech.documents.map((doc) => {
                              const isDocRej = doc.status === "REJECTED";
                              const isDocVal = doc.status === "VALIDATED";
                              return (
                                <div
                                  key={doc.id}
                                  className={`p-3 rounded-2xl border space-y-2 text-xs ${
                                    isDocRej
                                      ? "bg-rose-50/70 border-rose-200"
                                      : isDocVal
                                      ? "bg-emerald-50/50 border-emerald-200"
                                      : "bg-slate-50 border-slate-200"
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <span className="text-[10px] font-black uppercase text-slate-500 block">
                                        {doc.type}
                                      </span>
                                      <span className="font-bold text-slate-900 block truncate">
                                        {doc.fileName}
                                      </span>
                                    </div>
                                    <span
                                      className={`text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0 ${
                                        isDocRej
                                          ? "bg-rose-100 text-rose-700"
                                          : isDocVal
                                          ? "bg-emerald-100 text-emerald-700"
                                          : "bg-amber-100 text-amber-800"
                                      }`}
                                    >
                                      {isDocRej ? "Rejeté" : isDocVal ? "Validé" : "À vérifier"}
                                    </span>
                                  </div>

                                  {doc.comment && (
                                    <p className="text-[11px] font-semibold text-rose-700">
                                      Motif : {doc.comment}
                                    </p>
                                  )}

                                  <div className="flex items-center gap-1.5 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDocRejectReason(
                                          doc.comment || "Document illisible ou non conforme. Merci de le remplacer."
                                        );
                                        setViewerDoc({
                                          mechanicId: mech.id,
                                          mechanicName: mech.name,
                                          doc,
                                        });
                                      }}
                                      className="flex-1 py-1.5 px-2.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Consulter</span>
                                    </button>
                                    <a
                                      href={getDocUrl(doc, true)}
                                      download={doc.fileName}
                                      title="Enregistrer le document"
                                      className="py-1.5 px-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1 transition"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                      <span>Enregistrer</span>
                                    </a>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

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

          {/* ================================================================= */}
          {/* SECTION 1B : INFO-MÉCA (ARCHIVES MÉCANICIENS & RECONSULTATION)     */}
          {/* ================================================================= */}
          {activeTab === "info-meca" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Colonne gauche : Annuaire cliquable des mécaniciens */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-4 space-y-4 h-fit lg:sticky lg:top-24">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                      <FolderArchive className="w-4 h-4 text-indigo-600" />
                      <span>Répertoire Info-Méca ({infoFilteredMechanics.length})</span>
                    </h2>
                  </div>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={infoSearch}
                      onChange={(e) => setInfoSearch(e.target.value)}
                      placeholder="Rechercher nom, atelier, zone..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                {infoFilteredMechanics.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Aucun mécanicien ne correspond à cette recherche.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                    {infoFilteredMechanics.map((m) => {
                      const active = selectedInfoMech?.id === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedInfoMechId(m.id)}
                          className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer flex items-start justify-between gap-2 ${
                            active
                              ? "bg-[#0F172A] text-white border-[#0F172A] shadow-sm"
                              : "bg-slate-50 hover:bg-slate-100 text-slate-900 border-slate-200"
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <strong className="text-xs font-black block truncate">{m.name}</strong>
                            <span className={`text-[11px] block truncate ${active ? "text-slate-300" : "text-slate-500"}`}>
                              {m.businessName} • {m.phone}
                            </span>
                            <span className={`text-[10px] font-bold block ${active ? "text-indigo-300" : "text-slate-400"}`}>
                              {m.documents.length} doc(s) archivé(s) • {m.zone}
                            </span>
                          </div>
                          <span
                            className={`text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0 ${
                              m.status === "APPROVED"
                                ? "bg-emerald-500/20 text-emerald-500"
                                : m.status === "SUSPENDED" || m.status === "REJECTED"
                                ? "bg-rose-500/20 text-rose-500"
                                : "bg-amber-500/20 text-amber-500"
                            }`}
                          >
                            {m.status === "APPROVED"
                              ? "Agréé"
                              : m.status === "SUSPENDED"
                              ? "Suspendu"
                              : m.status === "REJECTED"
                              ? "Refusé"
                              : "Attente"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Colonne droite : Fiche complète & documents archivés du mécanicien cliqué */}
              <div className="lg:col-span-8 space-y-5">
                {!selectedInfoMech ? (
                  <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
                    <FolderArchive className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">Sélectionnez un mécanicien</p>
                    <p className="text-xs text-slate-400">
                      Cliquez sur un mécanicien à gauche pour ouvrir son dossier archivé complet.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* En-tête identité + actions rapides */}
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-white font-black text-sm flex items-center justify-center flex-shrink-0">
                            {selectedInfoMech.name
                              .split(" ")
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase())
                              .join("") || "RM"}
                          </div>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-base font-black text-slate-900">{selectedInfoMech.name}</h2>
                              <span
                                className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                                  selectedInfoMech.status === "APPROVED"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : selectedInfoMech.status === "SUSPENDED" || selectedInfoMech.status === "REJECTED"
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                                }`}
                              >
                                {selectedInfoMech.status}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-600">
                              {selectedInfoMech.businessName} • {selectedInfoMech.phone}
                              {selectedInfoMech.email ? ` • ${selectedInfoMech.email}` : ""}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Inscrit le{" "}
                              {selectedInfoMech.createdAt
                                ? new Date(selectedInfoMech.createdAt).toLocaleDateString("fr-FR", {
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric",
                                  })
                                : "—"}
                              {selectedInfoMech.approvedAt
                                ? ` • Agréé le ${new Date(selectedInfoMech.approvedAt).toLocaleDateString("fr-FR")}`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {selectedInfoMech.status === "SUSPENDED" ? (
                            <button
                              onClick={() => handleMechanicStatus(selectedInfoMech.id, selectedInfoMech.name, "REACTIVATE")}
                              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Débloquer ce compte</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setSuspendTargetId(selectedInfoMech.id);
                                selectSection("suspensions");
                              }}
                              className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Suspendre / Bloquer</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Indicateurs & informations archivées */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Expérience</span>
                          <strong className="text-sm font-black text-slate-900">
                            {selectedInfoMech.experience} ans
                          </strong>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Missions</span>
                          <strong className="text-sm font-black text-slate-900">
                            {selectedInfoMech.interventionsCount} intervention(s)
                          </strong>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Note client</span>
                          <strong className="text-sm font-black text-slate-900">
                            ★ {selectedInfoMech.ratingAverage.toFixed(1)} ({selectedInfoMech.ratingCount})
                          </strong>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Diagnostics</span>
                          <strong className="text-sm font-black text-emerald-700">
                            {selectedInfoMech.completedPaymentsTotal.toLocaleString("fr-FR")} F
                          </strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                        <span className="flex items-center gap-1.5 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-[#247BCE]" />
                          Zone : <strong className="text-slate-900">{selectedInfoMech.zone}</strong>
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedInfoMech.specialties.map((sp, i) => (
                            <span
                              key={i}
                              className="text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 px-2.5 py-0.5 rounded-md"
                            >
                              {sp}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Documents enregistrés consultables à tout moment */}
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-indigo-600" />
                            <span>Pièces justificatives enregistrées ({selectedInfoMech.documents.length})</span>
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Archives permanentes conservées dans SQLite : reconsultez ou téléchargez à tout moment.
                          </p>
                        </div>
                      </div>

                      {selectedInfoMech.documents.length === 0 ? (
                        <p className="text-xs text-slate-400 py-4">Aucun document déposé dans ce dossier.</p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {selectedInfoMech.documents.map((doc) => {
                            const isDocRej = doc.status === "REJECTED";
                            const isDocVal = doc.status === "VALIDATED";
                            return (
                              <div
                                key={doc.id}
                                className={`p-4 rounded-2xl border space-y-3 text-xs ${
                                  isDocRej
                                    ? "bg-rose-50/60 border-rose-200"
                                    : isDocVal
                                    ? "bg-emerald-50/40 border-emerald-200"
                                    : "bg-slate-50 border-slate-200"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <span className="text-[10px] font-black uppercase text-slate-400 block">
                                      {doc.type}
                                    </span>
                                    <strong className="text-slate-900 block truncate">{doc.fileName}</strong>
                                  </div>
                                  <span
                                    className={`text-[9px] font-black px-2 py-0.5 rounded-full flex-shrink-0 ${
                                      isDocRej
                                        ? "bg-rose-100 text-rose-700"
                                        : isDocVal
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-amber-100 text-amber-800"
                                    }`}
                                  >
                                    {isDocRej ? "Rejeté" : isDocVal ? "Validé ✓" : "En attente"}
                                  </span>
                                </div>

                                {doc.comment && (
                                  <p className="text-[11px] font-semibold text-rose-700 bg-white/80 p-2 rounded-xl border border-rose-100">
                                    Motif enregistré : {doc.comment}
                                  </p>
                                )}

                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDocRejectReason(
                                        doc.comment || "Document illisible ou non conforme. Merci de le remplacer."
                                      );
                                      setViewerDoc({
                                        mechanicId: selectedInfoMech.id,
                                        mechanicName: selectedInfoMech.name,
                                        doc,
                                      });
                                    }}
                                    className="flex-1 py-2 px-3 bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Reconsulter</span>
                                  </button>
                                  <a
                                    href={getDocUrl(doc, true)}
                                    download={doc.fileName}
                                    className="py-2 px-3 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Enregistrer</span>
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Historique des décisions administratives */}
                    <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
                      <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                        <History className="w-4 h-4 text-slate-500" />
                        <span>Historique administratif &amp; sanctions ({selectedInfoMech.verifications.length})</span>
                      </h3>
                      {selectedInfoMech.verifications.length === 0 ? (
                        <p className="text-xs text-slate-400">Aucune action enregistrée sur ce dossier pour le moment.</p>
                      ) : (
                        <div className="space-y-2">
                          {selectedInfoMech.verifications.map((ver) => (
                            <div
                              key={ver.id}
                              className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                            >
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2 font-black text-slate-800">
                                  <span>{ver.previousStatus}</span>
                                  <span>→</span>
                                  <span className="text-indigo-600">{ver.newStatus}</span>
                                </div>
                                {ver.decisionNote && (
                                  <p className="text-[11px] text-slate-600">{ver.decisionNote}</p>
                                )}
                              </div>
                              <span className="text-[10px] font-semibold text-slate-400 flex-shrink-0">
                                {new Date(ver.createdAt).toLocaleString("fr-FR")}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 1C : SUSPENSIONS & BLOCAGES (DÉLAIS AUTO + MANUEL)        */}
          {/* ================================================================= */}
          {activeTab === "suspensions" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Formulaire d'application de suspension / blocage */}
              <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-5 h-fit">
                <div>
                  <h2 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-rose-600" />
                    <span>Appliquer une sanction</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Prive immédiatement le mécanicien de son compte, avec motif et type de sanction visibles.
                  </p>
                </div>

                <form onSubmit={handleApplySuspension} className="space-y-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
                      Mécanicien concerné
                    </label>
                    <select
                      value={suspendTargetId}
                      onChange={(e) => setSuspendTargetId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
                    >
                      <option value="">-- Sélectionner un mécanicien --</option>
                      {mechanics
                        .filter((m) => m.status !== "SUSPENDED")
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.businessName} • {m.phone}) [{m.status}]
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
                      Type de suspension
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSuspendMode("TEMPORARY")}
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
                          suspendMode === "TEMPORARY"
                            ? "bg-amber-50 border-amber-400 ring-1 ring-amber-400"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                          <Calendar className="w-3.5 h-3.5 text-amber-600" />
                          <span>Temporaire</span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-snug">
                          Durée en jours ou mois. Déverrouillage automatique à l&apos;échéance.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSuspendMode("PERMANENT")}
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
                          suspendMode === "PERMANENT"
                            ? "bg-rose-50 border-rose-400 ring-1 ring-rose-400"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                          <Ban className="w-3.5 h-3.5 text-rose-600" />
                          <span>Blocage total</span>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-snug">
                          Permanent jusqu&apos;à décision manuelle de l&apos;administration.
                        </p>
                      </button>
                    </div>
                  </div>

                  {suspendMode === "TEMPORARY" && (
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                            Durée
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={365}
                            value={suspendDurationValue}
                            onChange={(e) => setSuspendDurationValue(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                            Unité
                          </label>
                          <select
                            value={suspendDurationUnit}
                            onChange={(e) => setSuspendDurationUnit(e.target.value as "DAYS" | "MONTHS")}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                          >
                            <option value="DAYS">Jours</option>
                            <option value="MONTHS">Mois</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "3 jours", val: 3, unit: "DAYS" as const },
                          { label: "7 jours", val: 7, unit: "DAYS" as const },
                          { label: "15 jours", val: 15, unit: "DAYS" as const },
                          { label: "1 mois", val: 1, unit: "MONTHS" as const },
                          { label: "3 mois", val: 3, unit: "MONTHS" as const },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setSuspendDurationValue(preset.val);
                              setSuspendDurationUnit(preset.unit);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-400 text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      <p className="text-[11px] font-semibold text-indigo-700">
                        Fin automatique estimée :{" "}
                        {(() => {
                          const d = new Date();
                          if (suspendDurationUnit === "MONTHS") {
                            d.setMonth(d.getMonth() + Math.max(1, suspendDurationValue));
                          } else {
                            d.setDate(d.getDate() + Math.max(1, suspendDurationValue));
                          }
                          return d.toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "long",
                            year: "numeric",
                          });
                        })()}
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
                      Motif affiché au mécanicien
                    </label>
                    <textarea
                      rows={3}
                      value={suspendReason}
                      onChange={(e) => setSuspendReason(e.target.value)}
                      placeholder={
                        suspendMode === "PERMANENT"
                          ? "Ex: Manquements répétés aux engagements tarifaires ROVIA."
                          : "Ex: Retard répété ou contrôle qualité temporaire du dossier."
                      }
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!suspendTargetId}
                    className="w-full py-3 px-4 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Ban className="w-4 h-4" />
                    <span>
                      {suspendMode === "PERMANENT"
                        ? "Bloquer définitivement ce compte"
                        : `Suspendre pour ${suspendDurationValue} ${
                            suspendDurationUnit === "MONTHS"
                              ? "mois"
                              : suspendDurationValue > 1
                              ? "jours"
                              : "jour"
                          }`}
                    </span>
                  </button>
                </form>
              </div>

              {/* Liste des comptes suspendus ou bloqués + déblocage anticipé */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xs font-black uppercase tracking-wider text-slate-900">
                      Comptes suspendus / bloqués ({suspendedMechanics.length})
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Débloquez manuellement avant le délai ou laissez l&apos;expiration automatique agir.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={suspensionsSearch}
                      onChange={(e) => setSuspensionsSearch(e.target.value)}
                      placeholder="Filtrer par nom..."
                      className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                {suspendedMechanics.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">Aucun compte suspendu ou bloqué</p>
                    <p className="text-xs text-slate-400">
                      Les suspensions temporaires expirées se réactivent automatiquement sans intervention.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {suspendedMechanics.map((m) => {
                      const isPerm = m.suspensionType === "PERMANENT";
                      const until = m.suspendedUntil ? new Date(m.suspendedUntil) : null;
                      return (
                        <div
                          key={m.id}
                          className="bg-white rounded-3xl border border-rose-200 p-5 space-y-3 shadow-xs"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <strong className="text-sm font-black text-slate-900">{m.name}</strong>
                                <span
                                  className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                                    isPerm
                                      ? "bg-rose-600 text-white"
                                      : "bg-amber-100 text-amber-800 border border-amber-200"
                                  }`}
                                >
                                  {isPerm
                                    ? "Blocage total (Définitif)"
                                    : `Suspension temporaire • ${m.suspensionDurationLabel || "Durée limitée"}`}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500">
                                {m.businessName} • {m.phone} • {m.zone}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() => {
                                  setSelectedInfoMechId(m.id);
                                  selectSection("info-meca");
                                }}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition"
                              >
                                Info-Méca
                              </button>
                              <button
                                onClick={() => handleMechanicStatus(m.id, m.name, "REACTIVATE")}
                                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl flex items-center gap-1.5 cursor-pointer transition"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                                <span>{isPerm ? "Lever le blocage" : "Débloquer avant terme"}</span>
                              </button>
                            </div>
                          </div>

                          <div className="p-3 rounded-2xl bg-rose-50/60 border border-rose-100 space-y-1.5 text-xs">
                            <p className="font-semibold text-slate-800">
                              Motif : {m.rejectionReason || "Décision administrative ROVIA."}
                            </p>
                            {!isPerm && until && (
                              <p className="text-[11px] font-bold text-indigo-700">
                                Déverrouillage automatique prévu le{" "}
                                {until.toLocaleString("fr-FR", {
                                  day: "2-digit",
                                  month: "long",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 2 : INTERVENTIONS & RADAR                                 */}
          {/* ================================================================= */}
          {activeTab === "interventions" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: "ALL", label: `Toutes (${requests.length})` },
                    { key: "SEARCHING", label: `En recherche (${searchingCount})` },
                    { key: "ACCEPTED", label: `En cours (${acceptedCount})` },
                    { key: "COMPLETED", label: `Terminées (${completedCount})` },
                    { key: "CANCELLED", label: `Annulées (${cancelledCount})` },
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
                  <span>{showRadarMap ? "Masquer la carte" : "Afficher le Radar"}</span>
                </button>
              </div>

              {showRadarMap && (
                <div className="h-[340px] rounded-3xl overflow-hidden border border-slate-200 shadow-2xs bg-white">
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
                <div className="bg-white border border-slate-200 rounded-3xl divide-y divide-slate-100 overflow-hidden">
                  {filteredRequests.map((req) => {
                    const clientFull = req.client?.user
                      ? `${req.client.user.firstName} ${req.client.user.lastName}`.trim()
                      : "Client ROVIA";
                    const mechUser = req.intervention?.mechanic?.user;
                    const mechFull = mechUser
                      ? `${mechUser.firstName} ${mechUser.lastName}`.trim()
                      : null;
                    const paymentAmt = req.intervention?.payment?.amount;
                    const minutesWaiting = Math.max(
                      1,
                      Math.round((Date.now() - new Date(req.createdAt).getTime()) / 60000)
                    );

                    return (
                      <div
                        key={req.id}
                        className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60 transition"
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
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{new Date(req.createdAt).toLocaleString("fr-FR")}</span>
                              {req.status === "SEARCHING" && (
                                <strong className="text-amber-700">({minutesWaiting} min)</strong>
                              )}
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
                              Libérer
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

          {/* ================================================================= */}
          {/* SECTION 3 : TARIFS OFFICIELS                                      */}
          {/* ================================================================= */}
          {activeTab === "pricing" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 p-6 bg-white border border-slate-200 rounded-3xl space-y-4">
                <div className="flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-black text-slate-900">Déplacement offert</h3>
                </div>
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                  <strong className="text-2xl font-black text-emerald-700 block">0 FCFA</strong>
                  <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                    Politique officielle ROVIA : aucun frais kilométrique n&apos;est facturé au client. Seuls les frais fixes de diagnostic s&apos;appliquent.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-8 p-6 bg-white border border-slate-200 rounded-3xl space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Car className="w-4 h-4 text-[#F28A38]" />
                    <span>Grille des frais de diagnostic (SQLite)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Les tarifs enregistrés ici s&apos;appliquent immédiatement chez le Client et le Mécanicien.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {FEE_LABELS.map((item) => (
                    <div
                      key={item.key}
                      className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <span className="font-bold text-slate-800">
                        {item.icon} {item.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={diagnosticGrid[item.key] ?? 0}
                          onChange={(e) =>
                            setDiagnosticGrid({ ...diagnosticGrid, [item.key]: Number(e.target.value) })
                          }
                          className="w-24 p-2 bg-white border border-slate-200 rounded-xl font-black text-slate-900 text-right focus:outline-none focus:border-indigo-600"
                        />
                        <span className="font-bold text-slate-500">F</span>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleSavePricing}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-xs transition cursor-pointer"
                >
                  Enregistrer les tarifs en base
                </button>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SECTION 4 : FINANCE, COMMISSIONS & EXPORT CSV                     */}
          {/* ================================================================= */}
          {activeTab === "finance" && (
            <div className="space-y-6">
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

              <div className="p-6 bg-white border border-slate-200 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-black text-slate-900">Taux de commission &amp; Export comptable</h2>
                  <p className="text-xs text-slate-500">Persisté dans SQLite et exportable au format CSV</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(Number(e.target.value))}
                    className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-900 focus:outline-none focus:border-indigo-600 w-24"
                  />
                  <span className="text-sm font-bold text-slate-600">%</span>
                  <button
                    onClick={handleSaveCommission}
                    className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    Enregistrer
                  </button>
                  <button
                    onClick={handleExportPaymentsCsv}
                    className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Exporter CSV</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 bg-white border border-slate-200 rounded-3xl space-y-3">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Performance par mécanicien
                  </h3>
                  <div className="divide-y divide-slate-100 text-xs">
                    {mechanics.map((m) => (
                      <div key={m.id} className="py-2.5 flex items-center justify-between">
                        <div>
                          <strong className="text-slate-900 block">{m.name}</strong>
                          <span className="text-[11px] text-slate-500">{m.interventionsCount} mission(s)</span>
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

                <div className="p-5 bg-white border border-slate-200 rounded-3xl space-y-3">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Journal des règlements ({payments.length})
                  </h3>
                  {payments.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">Aucun paiement enregistré en base.</p>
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

          {/* ================================================================= */}
          {/* SECTION 5 : CLIENTS, AVIS & LITIGES                               */}
          {/* ================================================================= */}
          {activeTab === "clients" && (
            <div className="space-y-6">
              <div className="p-6 bg-white border border-slate-200 rounded-3xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Comptes Clients ({filteredClients.length})
                  </h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Rechercher client..."
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                {filteredClients.length === 0 ? (
                  <p className="text-xs text-slate-500">Aucun client trouvé.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredClients.map((c) => {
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
                <div className="p-6 bg-white border border-slate-200 rounded-3xl space-y-3">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-amber-500" />
                    <span>Avis clients ({reviews.length})</span>
                  </h3>
                  {reviews.length === 0 ? (
                    <p className="text-xs text-slate-400">Aucun avis enregistré pour le moment.</p>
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

                <div className="p-6 bg-white border border-slate-200 rounded-3xl space-y-3">
                  <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <MessageSquareWarning className="w-4 h-4 text-rose-500" />
                    <span>Réclamations &amp; Litiges ({complaints.length})</span>
                  </h3>
                  {complaints.length === 0 ? (
                    <p className="text-xs text-slate-400">Aucune réclamation ouverte.</p>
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
        </main>
      </div>

      {/* ===================================================================== */}
      {/* MODAL VISIONNEUSE DE DOCUMENT (CONSULTER / ENREGISTRER / REJETER)     */}
      {/* ===================================================================== */}
      {viewerDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 block">
                  {viewerDoc.doc.type} • Dossier de {viewerDoc.mechanicName}
                </span>
                <h3 className="text-sm font-black text-slate-900">{viewerDoc.doc.fileName}</h3>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={getDocUrl(viewerDoc.doc, true)}
                  download={viewerDoc.doc.fileName}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Enregistrer</span>
                </a>
                <button
                  onClick={() => setViewerDoc(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Zone d'aperçu */}
            <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center min-h-[320px]">
              {isImageFile(viewerDoc.doc.fileName) ? (
                <img
                  src={getDocUrl(viewerDoc.doc, false)}
                  alt={viewerDoc.doc.fileName}
                  className="max-h-[440px] max-w-full rounded-xl shadow-md object-contain bg-white"
                />
              ) : (
                <iframe
                  src={getDocUrl(viewerDoc.doc, false)}
                  title={viewerDoc.doc.fileName}
                  className="w-full h-[420px] rounded-xl border border-slate-200 bg-white"
                />
              )}
            </div>

            {/* Actions administratives sur ce document précis */}
            <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Motif en cas de rejet (affiché directement chez le mécanicien pour remplacement) :
                </label>
                <input
                  type="text"
                  value={docRejectReason}
                  onChange={(e) => setDocRejectReason(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  onClick={() => handleReviewDocument(viewerDoc.doc.id, "REJECTED", docRejectReason)}
                  className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl transition cursor-pointer"
                >
                  Rejeter ce document avec motif
                </button>
                <button
                  onClick={() => handleReviewDocument(viewerDoc.doc.id, "VALIDATED")}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl transition cursor-pointer"
                >
                  Valider ce document ✓
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
