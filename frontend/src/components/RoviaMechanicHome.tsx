"use client";

import { useState, useEffect } from "react";
import { 
  Wrench, 
  MapPin, 
  Phone, 
  MessageSquare, 
  ShieldCheck, 
  CheckCircle2, 
  X, 
  AlertTriangle, 
  Car, 
  Truck, 
  Navigation, 
  DollarSign, 
  TrendingUp, 
  Clock, 
  User, 
  Volume2, 
  VolumeX, 
  Bell, 
  ArrowRight, 
  Play, 
  Pause, 
  Calendar, 
  ChevronRight, 
  ShieldAlert, 
  Home as HomeIcon, 
  Radio, 
  ClipboardCheck, 
  Wallet, 
  Award, 
  Compass, 
  Laptop, 
  Smartphone,
  SlidersHorizontal,
  Flame,
  FileText,
  AlertCircle
} from "lucide-react";

export type VerificationStatus =
  | "PENDING"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "DOCUMENTS_REQUIRED"
  | "SUSPENDED";

interface RoviaMechanicHomeProps {
  mechanicName?: string;
  initialStatus?: VerificationStatus;
  onLogout: () => void;
}

interface IncomingRequest {
  id: string;
  clientName: string;
  clientPhone: string;
  vehicle: string;
  vehicleCategory: string;
  breakdownType: string;
  location: string;
  distance: string;
  eta: string;
  timeAgo: string;
  estimatedPrice: string;
  notes: string;
}

export default function RoviaMechanicHome({
  mechanicName = "Mamadou Koné",
  initialStatus = "APPROVED",
  onLogout,
}: RoviaMechanicHomeProps) {
  // Navigation tabs (Section 8: 5 tabs)
  const [activeTab, setActiveTab] = useState<"home" | "requests" | "interventions" | "earnings" | "profile">("home");
  
  // Verification status (default to APPROVED so user can test all driver features immediately, but can toggle)
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(initialStatus);

  // Online / Offline Availability Toggle (Section 3: Uber Driver style)
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Responsive device view mode
  const [deviceMode, setDeviceMode] = useState<"auto" | "desktop" | "mobile">("auto");

  // Notifications
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsCount, setNotificationsCount] = useState(1);

  // Active Intervention State (Section 6: En route, Arrivé, Diagnostic, Réparation, Terminé)
  const [activeIntervention, setActiveIntervention] = useState<{
    id: string;
    request: IncomingRequest;
    step: 1 | 2 | 3 | 4 | 5;
    quoteAmount: number;
    quoteDiagnostic: number;
    quoteParts: number;
  } | null>(null);

  // Incoming Requests queue (Section 5)
  const [requestsList, setRequestsList] = useState<IncomingRequest[]>([
    {
      id: "req-101",
      clientName: "Jean-Marie Kouassi",
      clientPhone: "+225 07 48 92 11 00",
      vehicle: "Toyota Corolla 2022 (CI-5491-EF)",
      vehicleCategory: "Voiture",
      breakdownType: "Batterie à plat & Démarrage",
      location: "Cocody Riviera Golf, Carrefour Mitterrand",
      distance: "850 m",
      eta: "3 min",
      timeAgo: "Il y a 1 min",
      estimatedPrice: "15 000 - 25 000 FCFA",
      notes: "Le démarreur clique mais le moteur ne tourne pas. Besoin de booster ou test batterie.",
    },
    {
      id: "req-102",
      clientName: "Awa Touré",
      clientPhone: "+225 05 12 34 88 99",
      vehicle: "Peugeot 3008 (CI-9821-AB)",
      vehicleCategory: "SUV",
      breakdownType: "Crevaison & Écrou antivol bloqué",
      location: "Boulevard de France, face Ambassade",
      distance: "1.4 km",
      eta: "6 min",
      timeAgo: "Il y a 3 min",
      estimatedPrice: "10 000 - 15 000 FCFA",
      notes: "Roue avant droite complètement dégonflée, pas de cric hydraulique.",
    },
  ]);

  // Statistics (Section 4)
  const stats = {
    todayInterventions: 4,
    completedTotal: 312,
    todayEarnings: 65000,
    weekEarnings: 285000,
    monthEarnings: 1120000,
    rating: 4.9,
    acceptanceRate: 96,
  };

  // Step definitions for on-site mission
  const interventionSteps = [
    { num: 1, label: "En route vers le client", desc: "Suivi GPS actif, client informé de votre approche" },
    { num: 2, label: "Arrivé sur les lieux", desc: "Contact visuel avec le véhicule en panne" },
    { num: 3, label: "Diagnostic en cours", desc: "Inspection valise OBD et vérification des organes" },
    { num: 4, label: "Réparation & Dépannage", desc: "Travaux en cours selon le devis validé" },
    { num: 5, label: "Intervention terminée", desc: "Paiement validé par le client via Wave / OM" },
  ];

  // Actions
  const handleAcceptRequest = (req: IncomingRequest) => {
    setActiveIntervention({
      id: `INT-${Date.now()}`,
      request: req,
      step: 1,
      quoteAmount: 20000,
      quoteDiagnostic: 5000,
      quoteParts: 15000,
    });
    setRequestsList(requestsList.filter((r) => r.id !== req.id));
    setActiveTab("interventions");
  };

  const handleRejectRequest = (id: string) => {
    setRequestsList(requestsList.filter((r) => r.id !== id));
  };

  const handleNextStep = () => {
    if (!activeIntervention) return;
    if (activeIntervention.step < 5) {
      setActiveIntervention({
        ...activeIntervention,
        step: (activeIntervention.step + 1) as any,
      });
    } else {
      // Completed
      alert("Félicitations ! Intervention clôturée. Montant crédité sur votre compte artisan.");
      setActiveIntervention(null);
      setActiveTab("home");
    }
  };

  const isApproved = verificationStatus === "APPROVED";

  // =========================================================================
  // VIEW: PENDING VERIFICATION STATE (SECTION 9)
  // =========================================================================
  if (!isApproved) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-4 lg:p-8 flex flex-col justify-between font-sans select-none text-slate-900">
        <header className="max-w-xl mx-auto w-full flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#101B2A] text-white flex items-center justify-center font-bold">
              <Wrench className="w-5 h-5 text-[#F28A38]" />
            </div>
            <div>
              <h1 className="text-base font-black text-[#101B2A]">ROVIA Mécanicien Pro</h1>
              <p className="text-xs text-slate-500 font-medium">{mechanicName}</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="text-xs font-bold text-slate-700 px-3.5 py-2 bg-white rounded-xl border border-slate-200 shadow-sm transition"
          >
            Déconnexion
          </button>
        </header>

        <main className="max-w-lg mx-auto w-full my-auto py-8 space-y-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200 flex items-center justify-center mx-auto text-amber-600 shadow-sm animate-pulse">
            <Clock className="w-10 h-10" />
          </div>

          <div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 px-3 py-1 rounded-full border border-amber-200">
              Dossier en cours d&apos;examen
            </span>
            <h2 className="text-2xl font-black text-[#101B2A] mt-3">
              Votre profil est en cours de vérification
            </h2>
            <p className="text-xs text-slate-600 mt-2 max-w-md mx-auto leading-relaxed font-medium">
              Conformément à la charte de sécurité ROVIA, l&apos;administration vérifie l&apos;authenticité de votre pièce d&apos;identité et de vos diplômes mécaniques sous 24 à 48 heures.
            </p>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm text-left text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Pièce d&apos;identité officielle (CNI)</span>
              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">Reçue ✓</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Attestation de qualification mécanique</span>
              <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded font-bold">En vérification...</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-700">Statut de disponibilité</span>
              <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded font-bold">Verrouillé</span>
            </div>
          </div>

          {/* Quick simulation button for testing */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl space-y-2">
            <p className="text-xs font-bold text-[#247BCE]">
              💡 Tester l&apos;interface mécanicien validé (Démo) :
            </p>
            <button
              onClick={() => setVerificationStatus("APPROVED")}
              className="w-full py-3 bg-[#247BCE] hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Activer le statut « Compte Approuvé »</span>
            </button>
          </div>
        </main>

        <footer className="text-center text-xs text-slate-400 font-medium">
          ROVIA Plateforme Pro • Support Prestataires : +225 27 20 00 00 00
        </footer>
      </div>
    );
  }

  // =========================================================================
  // VIEW: APPROVED PRO MECHANIC HOMEPAGE (SECTIONS 1 THROUGH 8)
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans select-none text-slate-900 flex flex-col pb-24 lg:pb-8">
      
      {/* =========================================================================
          SECTION 2: EN-TÊTE DU MÉCANICIEN & DEVICE SWITCHER
          ========================================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm px-4 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Left: Avatar & Identity */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#101B2A] to-[#247BCE] text-white flex items-center justify-center font-black text-sm shadow-md">
                MK
              </div>
              <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 border-2 border-white rounded-full ${
                isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`} />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-black text-[#101B2A] leading-tight">
                  Bonjour, {mechanicName.split(" ")[0]} 👋
                </h1>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" /> Compte vérifié
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Atelier Koné • Diagnostic valise &amp; Moteur thermique
              </p>
            </div>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1 text-xs font-bold text-slate-600">
            <button
              onClick={() => setActiveTab("home")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "home" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Tableau de bord
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`relative px-3 py-2 rounded-xl transition ${activeTab === "requests" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              <span>Demandes reçues</span>
              {requestsList.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-[#F28A38] text-white text-[9px] font-black rounded-full">
                  {requestsList.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("interventions")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "interventions" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Intervention en cours {activeIntervention && "⚡"}
            </button>
            <button
              onClick={() => setActiveTab("earnings")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "earnings" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Mes revenus
            </button>
            <button
              onClick={() => setActiveTab("profile")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "profile" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Profil &amp; Outils
            </button>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Audio alert toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              title={soundEnabled ? "Son activé pour nouvelles demandes" : "Son coupé"}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            {/* Notification Bell */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              <Bell className="w-4 h-4 text-[#101B2A]" />
              {notificationsCount > 0 && (
                <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-[#F28A38] text-white text-[8px] font-black rounded-full flex items-center justify-center animate-pulse">
                  {notificationsCount}
                </span>
              )}
            </button>

            {/* Quick Status reset to Pending test */}
            <button
              onClick={() => setVerificationStatus("PENDING")}
              className="hidden sm:inline px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-bold rounded-lg border border-slate-200"
              title="Tester vue En attente"
            >
              Simuler En attente
            </button>

            <button
              onClick={onLogout}
              className="text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-2 rounded-xl transition"
            >
              Quitter
            </button>
          </div>
        </div>
      </header>

      {/* Notifications Popover */}
      {showNotifications && (
        <div className="max-w-7xl mx-auto px-4 lg:px-8 mt-2 z-50">
          <div className="p-4 bg-white rounded-2xl shadow-yango-elevated border border-slate-200 text-xs space-y-2 max-w-md ml-auto">
            <div className="flex items-center justify-between font-bold text-slate-900 border-b pb-2">
              <span>Alertes Professionnelles ROVIA</span>
              <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-xl flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Virement hebdomadaire envoyé</p>
                <p className="text-[11px] text-emerald-700">285 000 FCFA transférés vers votre compte Wave Pro.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MAIN CONTAINER WITH DUAL DESKTOP SPLIT AND MOBILE ADAPTATION
          ========================================================================= */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 lg:px-8 py-6 space-y-6">
        
        {/* =========================================================================
            SECTION 3: DISPONIBILITÉ DU MÉCANICIEN (UBER / BOLT DRIVER STYLE)
            ========================================================================= */}
        <section className={`p-5 lg:p-6 rounded-3xl border-2 transition-all duration-300 shadow-yango flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isOnline
            ? "bg-gradient-to-r from-emerald-50 via-teal-50 to-white border-emerald-400"
            : "bg-white border-slate-200"
        }`}>
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-md transition-all ${
              isOnline ? "bg-emerald-600 ring-4 ring-emerald-200" : "bg-slate-400"
            }`}>
              {isOnline ? <Radio className="w-7 h-7 animate-pulse" /> : <Pause className="w-7 h-7" />}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-[#101B2A]">
                  Statut : {isOnline ? "EN LIGNE (DISPONIBLE)" : "HORS LIGNE"}
                </h2>
                <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                  isOnline ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"
                }`}>
                  {isOnline ? "Prêt à intervenir" : "Pause"}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 font-medium">
                {isOnline
                  ? "Vous apparaissez sur la carte radar des clients et recevez les demandes d'urgence à proximité."
                  : "Vous ne recevez actuellement aucune nouvelle demande de dépannage."}
              </p>
            </div>
          </div>

          {/* Big Animated Toggle Button (Uber Driver Style) */}
          <button
            onClick={() => setIsOnline(!isOnline)}
            className={`py-3.5 px-8 rounded-2xl font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
              isOnline
                ? "bg-slate-900 hover:bg-slate-800 text-white"
                : "bg-emerald-600 hover:bg-emerald-500 text-white"
            }`}
          >
            {isOnline ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Passer hors ligne</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>PASSER EN LIGNE</span>
              </>
            )}
          </button>
        </section>

        {/* =========================================================================
            SECTION 4: TABLEAU DE BORD STATISTIQUE (4 CARTES MODERNES)
            ========================================================================= */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 lg:p-5 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Interventions du jour</p>
              <h3 className="text-2xl font-black text-[#101B2A] mt-1">{stats.todayInterventions}</h3>
              <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
                <TrendingUp className="w-3 h-3" /> Objectif quotidien 80%
              </span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#247BCE] flex items-center justify-center font-bold">
              <Wrench className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 lg:p-5 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Revenus du jour</p>
              <h3 className="text-2xl font-black text-emerald-600 mt-1">{stats.todayEarnings.toLocaleString()} F</h3>
              <span className="text-[10px] font-medium text-slate-500">Paiements Wave &amp; OM</span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 lg:p-5 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Note de satisfaction</p>
              <h3 className="text-2xl font-black text-amber-500 mt-1 flex items-center gap-1">
                ★ {stats.rating}
              </h3>
              <span className="text-[10px] font-medium text-slate-500">{stats.completedTotal} avis clients</span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 lg:p-5 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Taux d&apos;acceptation</p>
              <h3 className="text-2xl font-black text-[#101B2A] mt-1">{stats.acceptanceRate}%</h3>
              <span className="text-[10px] font-bold text-blue-600">Badge Top Prestataire</span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* =========================================================================
            SPLIT LAYOUT: LEFT SIDE ACTIVE WORKSPACE & RIGHT SIDE DESKTOP GPS RADAR
            ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT 7 COLS: MISSION EN COURS & NOUVELLES DEMANDES */}
          <div className="lg:col-span-7 space-y-6">

            {/* =========================================================================
                SECTION 6: INTERVENTION EN COURS (SI ACCEPTÉE)
                ========================================================================= */}
            {activeIntervention && (
              <section className="p-6 bg-gradient-to-br from-[#101B2A] to-[#1E3A5F] text-white rounded-3xl shadow-yango-elevated border-2 border-[#247BCE] space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-700">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full bg-[#F28A38] animate-ping" />
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider bg-[#F28A38] text-white px-2.5 py-0.5 rounded-full">
                        Mission Prioritaire En Cours
                      </span>
                      <h3 className="text-base font-black text-white mt-1">
                        {activeIntervention.request.clientName} • {activeIntervention.request.vehicle}
                      </h3>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-[#38BDF8]">
                    Étape {activeIntervention.step}/5
                  </span>
                </div>

                {/* Step Progression Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-slate-300">
                    <span>{interventionSteps[activeIntervention.step - 1].label}</span>
                    <span className="text-[#38BDF8]">{Math.round((activeIntervention.step / 5) * 100)}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#247BCE] to-[#F28A38] transition-all duration-500 rounded-full"
                      style={{ width: `${(activeIntervention.step / 5) * 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {interventionSteps[activeIntervention.step - 1].desc}
                  </p>
                </div>

                {/* Location & Details Card */}
                <div className="p-4 bg-slate-900/80 rounded-2xl border border-slate-700 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Panne signalée :</span>
                    <span className="font-black text-[#F28A38]">{activeIntervention.request.breakdownType}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Localisation GPS :</span>
                    <span className="font-bold text-white text-right max-w-xs truncate">{activeIntervention.request.location}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Devis pièces &amp; réparation :</span>
                    <span className="font-black text-emerald-400">{activeIntervention.quoteAmount.toLocaleString()} FCFA</span>
                  </div>
                </div>

                {/* Direct Action Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <a
                    href={`tel:${activeIntervention.request.clientPhone}`}
                    className="py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Appeler</span>
                  </a>

                  <button
                    onClick={() => alert(`Messagerie avec ${activeIntervention.request.clientName} ouverte.`)}
                    className="py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Message</span>
                  </button>

                  <button
                    onClick={handleNextStep}
                    className="col-span-2 sm:col-span-1 py-3 px-4 bg-[#F28A38] hover:bg-[#E07A2A] text-white font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow-lg shadow-[#F28A38]/30"
                  >
                    <span>{activeIntervention.step === 5 ? "Clôturer ✓" : "Étape suivante →"}</span>
                  </button>
                </div>
              </section>
            )}

            {/* =========================================================================
                SECTION 5: DEMANDES DE DÉPANNAGE À PROXIMITÉ
                ========================================================================= */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base lg:text-lg font-black text-[#101B2A] tracking-tight flex items-center gap-2">
                    <Radio className="w-5 h-5 text-[#F28A38] animate-pulse" />
                    <span>Demandes d&apos;intervention à proximité ({requestsList.length})</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {isOnline
                      ? "Notifications radar actives dans un rayon de 5 km"
                      : "Passez en ligne pour recevoir les alertes des clients"}
                  </p>
                </div>

                <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                  Temps réel
                </span>
              </div>

              {/* Offline Banner */}
              {!isOnline && (
                <div className="p-4 bg-slate-100 rounded-3xl border border-slate-200 text-center py-8">
                  <Pause className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">Vous êtes actuellement hors ligne</p>
                  <p className="text-xs text-slate-500 mt-1">Activez votre disponibilité pour voir et accepter les demandes.</p>
                </div>
              )}

              {/* Empty state when online */}
              {isOnline && requestsList.length === 0 && !activeIntervention && (
                <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-2 shadow-sm">
                  <div className="w-12 h-12 rounded-full bg-blue-50 text-[#247BCE] flex items-center justify-center mx-auto animate-pulse">
                    <Compass className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-black text-slate-800">Recherche de pannes aux alentours...</h4>
                  <p className="text-xs text-slate-500">
                    Vous serez alerté par signal sonore dès qu&apos;un automobiliste signale une panne dans votre secteur.
                  </p>
                </div>
              )}

              {/* Request Cards (Uber / Bolt Driver Style) */}
              {isOnline && (
                <div className="space-y-4">
                  {requestsList.map((req) => (
                    <div
                      key={req.id}
                      className="p-5 bg-white rounded-3xl border-2 border-slate-200/80 hover:border-[#247BCE] shadow-yango hover:shadow-yango-elevated transition-all space-y-4"
                    >
                      {/* Top Header of request */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#F28A38] flex items-center justify-center font-bold text-xl flex-shrink-0">
                            ⚡
                          </div>
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                              Urgence • {req.timeAgo}
                            </span>
                            <h4 className="text-sm font-black text-[#101B2A] mt-1">{req.breakdownType}</h4>
                            <p className="text-xs text-slate-500 font-medium">{req.vehicle} ({req.vehicleCategory})</p>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 block">
                            {req.estimatedPrice}
                          </span>
                          <span className="text-[11px] font-bold text-[#247BCE] mt-1 block">
                            📍 {req.distance} ({req.eta})
                          </span>
                        </div>
                      </div>

                      {/* Location & Client Note */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs space-y-1.5">
                        <div className="flex items-center gap-2 text-slate-700 font-bold">
                          <MapPin className="w-4 h-4 text-[#247BCE] flex-shrink-0" />
                          <span className="truncate">{req.location}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 italic pl-6">
                          « {req.notes} » — <strong className="text-slate-700 font-bold">{req.clientName}</strong>
                        </p>
                      </div>

                      {/* Two Action Buttons (Accepter / Refuser) */}
                      <div className="flex gap-2.5 pt-1">
                        <button
                          onClick={() => handleRejectRequest(req.id)}
                          className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                        >
                          Ignorer / Refuser
                        </button>

                        <button
                          onClick={() => handleAcceptRequest(req)}
                          className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>ACCEPTER L&apos;INTERVENTION</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* =========================================================================
                SECTION 7: HISTORIQUE RÉCENT DES DÉPANNAGES
                ========================================================================= */}
            <section className="space-y-3 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-[#101B2A] tracking-tight">
                    Mes dernières interventions clôturées
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">Revenus directement crédités sur votre portefeuille</p>
                </div>
                <button onClick={() => setActiveTab("earnings")} className="text-xs font-bold text-[#247BCE] hover:underline">
                  Voir tout
                </button>
              </div>

              <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900">Diagnostic Valise &amp; Remplacement Courroie</h4>
                    <p className="text-[11px] text-slate-500 font-medium">Client : Kouamé Serge • Plateau Dokui</p>
                    <p className="text-[10px] text-slate-400">Facturé : 35 000 FCFA • Commission AVYRO 15%</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-black text-emerald-600 block">+ 29 750 FCFA net</span>
                  <span className="text-[10px] text-slate-400">Aujourd&apos;hui 10:45</span>
                </div>
              </div>
            </section>

          </div>

          {/* RIGHT 5 COLS: DEDICATED GPS MAP PATROL VIEW (DESKTOP) */}
          <div className="hidden lg:block lg:col-span-5 sticky top-24 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#101B2A] tracking-tight flex items-center gap-2">
                  <Compass className="w-5 h-5 text-[#247BCE]" />
                  <span>Radar GPS de patrouille en direct</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Votre zone d&apos;intervention active (Abidjan Nord &amp; Sud)
                </p>
              </div>
            </div>

            {/* Interactive Desktop Vector Map */}
            <div className="relative w-full h-[580px] bg-slate-100 rounded-3xl border border-slate-200/80 shadow-yango-elevated overflow-hidden yango-map-bg">
              <svg className="w-full h-full object-cover" xmlns="http://www.w3.org/2000/svg">
                <path d="M -50,420 Q 300,340 600,440 T 1300,380 L 1300,640 L -50,640 Z" fill="#E0F2FE" opacity="0.9" />
                <path d="M -50,120 L 900,450" stroke="#FFFFFF" strokeWidth="26" strokeLinecap="round" />
                <path d="M -50,120 L 900,450" stroke="#CBD5E1" strokeWidth="16" strokeLinecap="round" />
                <path d="M 450,-50 L 300,650" stroke="#FFFFFF" strokeWidth="24" strokeLinecap="round" />
                <path d="M 450,-50 L 300,650" stroke="#CBD5E1" strokeWidth="14" strokeLinecap="round" />
              </svg>

              {/* Mechanic Position Pin */}
              <div className="absolute top-[48%] left-[50%] -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
                <div className="relative flex items-center justify-center">
                  <div className={`w-12 h-12 rounded-full ${isOnline ? "bg-emerald-500/30 animate-pulse-glow" : "bg-slate-400/30"}`} />
                  <div className={`absolute w-6 h-6 rounded-full border-2 border-white shadow-lg ${isOnline ? "bg-emerald-600" : "bg-slate-500"}`} />
                </div>
                <div className="mt-1 bg-[#101B2A] text-white px-3 py-1 rounded-full shadow-yango text-xs font-bold flex items-center gap-1.5 border border-slate-700">
                  <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 animate-ping" : "bg-slate-400"}`} />
                  <span>Votre atelier mobile ({mechanicName})</span>
                </div>
              </div>

              {/* Pending Requests on Map */}
              {requestsList.map((req, idx) => (
                <div
                  key={req.id}
                  className="absolute flex flex-col items-center cursor-pointer animate-float"
                  style={{ top: idx === 0 ? "30%" : "62%", left: idx === 0 ? "38%" : "68%" }}
                >
                  <div className="bg-white px-2 py-0.5 rounded-full shadow border border-slate-200 text-[10px] font-bold text-slate-900 flex items-center gap-1 mb-1">
                    <span className="text-rose-600">⚡ {req.breakdownType.split(" ")[0]}</span>
                    <span>• {req.distance}</span>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg border-2 border-white">
                    <Car className="w-4 h-4 text-white" />
                  </div>
                </div>
              ))}

              {/* Map Footer Card */}
              <div className="absolute bottom-4 inset-x-4 bg-white/95 backdrop-blur-md rounded-2xl p-3.5 shadow-yango border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">Patrouille : Cocody &amp; Plateau</p>
                  <p className="text-[10px] text-slate-500">Rayon actif : 5.0 km • Temps moyen réponse : 3 min</p>
                </div>
                <span className="px-2 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-lg text-[10px]">
                  Signal GPS Fort
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* =========================================================================
            SECTION 7 (FULL DETAILS): MES REVENUS (TAB EARNINGS)
            ========================================================================= */}
        {activeTab === "earnings" && (
          <section className="p-6 bg-white rounded-3xl border border-slate-200 shadow-yango space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-[#101B2A]">Mes Revenus &amp; Versements</h3>
                <p className="text-xs text-slate-500 font-medium">Bilan de vos encaissements et commissions plateforme</p>
              </div>

              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                Versement automatique chaque lundi
              </span>
            </div>

            {/* Income breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold">Aujourd&apos;hui</span>
                <p className="text-2xl font-black text-[#101B2A] mt-1">{stats.todayEarnings.toLocaleString()} FCFA</p>
                <p className="text-[10px] text-emerald-600 font-bold mt-1">4 missions clôturées</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold">Cette semaine</span>
                <p className="text-2xl font-black text-[#247BCE] mt-1">{stats.weekEarnings.toLocaleString()} FCFA</p>
                <p className="text-[10px] text-blue-600 font-bold mt-1">+18% par rapport à la semaine passée</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold">Ce mois-ci</span>
                <p className="text-2xl font-black text-emerald-600 mt-1">{stats.monthEarnings.toLocaleString()} FCFA</p>
                <p className="text-[10px] text-emerald-700 font-bold mt-1">Net après prélèvement 15%</p>
              </div>
            </div>

            {/* Simulated Weekly Graph */}
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-700">Activité hebdomadaire des gains</span>
              <div className="h-32 flex items-end justify-between gap-2 pt-4 px-2">
                {[
                  { day: "Lun", val: 45000, h: "50%" },
                  { day: "Mar", val: 60000, h: "70%" },
                  { day: "Mer", val: 35000, h: "40%" },
                  { day: "Jeu", val: 50000, h: "60%" },
                  { day: "Ven", val: 80000, h: "90%" },
                  { day: "Sam", val: 95000, h: "100%" },
                  { day: "Dim", val: 65000, h: "75%" },
                ].map((bar) => (
                  <div key={bar.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[9px] font-bold text-slate-500 hidden sm:inline">{bar.val / 1000}k</span>
                    <div
                      className="w-full bg-[#247BCE] hover:bg-[#F28A38] rounded-t-lg transition-all"
                      style={{ height: bar.h }}
                    />
                    <span className="text-[10px] font-bold text-slate-700">{bar.day}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

      </main>

      {/* =========================================================================
          SECTION 8: NAVIGATION INFÉRIEURE MOBILE FIXE (5 ONGLETS)
          ========================================================================= */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-yango-sheet py-2.5 px-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <button
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "home" ? "text-[#247BCE]" : "text-slate-400"}`}
          >
            <HomeIcon className={`w-5 h-5 ${activeTab === "home" ? "stroke-[2.5]" : ""}`} />
            <span className="text-[9px] font-bold">Accueil</span>
          </button>

          <button
            onClick={() => setActiveTab("requests")}
            className={`relative flex flex-col items-center gap-0.5 ${activeTab === "requests" ? "text-[#247BCE]" : "text-slate-400"}`}
          >
            <Radio className={`w-5 h-5 ${activeTab === "requests" ? "stroke-[2.5]" : ""}`} />
            <span className="text-[9px] font-bold">Demandes</span>
            {requestsList.length > 0 && (
              <span className="absolute -top-1 right-2 w-2 h-2 bg-[#F28A38] rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("interventions")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "interventions" ? "text-[#247BCE]" : "text-slate-400"}`}
          >
            <Wrench className={`w-5 h-5 ${activeTab === "interventions" ? "stroke-[2.5]" : ""}`} />
            <span className="text-[9px] font-bold">Missions</span>
          </button>

          <button
            onClick={() => setActiveTab("earnings")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "earnings" ? "text-[#247BCE]" : "text-slate-400"}`}
          >
            <Wallet className={`w-5 h-5 ${activeTab === "earnings" ? "stroke-[2.5]" : ""}`} />
            <span className="text-[9px] font-bold">Revenus</span>
          </button>

          <button
            onClick={() => setActiveTab("profile")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "profile" ? "text-[#247BCE]" : "text-slate-400"}`}
          >
            <User className={`w-5 h-5 ${activeTab === "profile" ? "stroke-[2.5]" : ""}`} />
            <span className="text-[9px] font-bold">Profil</span>
          </button>
        </div>
      </nav>

    </div>
  );
}
