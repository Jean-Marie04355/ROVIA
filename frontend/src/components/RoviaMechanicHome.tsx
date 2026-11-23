"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import RoviaCommunicationModal from "./RoviaCommunicationModal";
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
  Clock, 
  User, 
  Volume2, 
  VolumeX, 
  ArrowRight, 
  ExternalLink,
  Check, 
  RefreshCw, 
  Radio, 
  Compass, 
  LogOut,
  Wallet,
  Sparkles,
  HelpCircle
} from "lucide-react";
import {
  fetchNearbyMechanics,
  updateMechanicAvailability,
  fetchBreakdownRequests,
  acceptBreakdownRequest,
  cancelInterventionByMechanic,
  updateInterventionStep,
  fetchMechanicStats
} from "@/lib/api";

// Carte interactive Leaflet sans SSR
const RoviaRealMap = dynamic(() => import("@/components/RoviaRealMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-[#101B2A] flex items-center justify-center text-slate-400 text-xs font-bold animate-pulse">
      Chargement du radar GPS ROVIA...
    </div>
  ),
});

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
  lat: number;
  lng: number;
  distance: string;
  eta: string;
  diagnosticFee: number;
  notes: string;
}

// Grille officielle des frais de diagnostic par catégorie (calibrée avec l'espace client)
const DIAGNOSTIC_FEES: Record<string, number> = {
  moto: 1500,
  voiture: 3000,
  camion: 5000,
  tracteur: 5000,
  chantier: 7000,
  groupe: 2500,
  industrie: 3000,
  autre: 2000,
};

export default function RoviaMechanicHome({
  mechanicName = "Mamadou Koné",
  initialStatus = "APPROVED",
  onLogout,
}: RoviaMechanicHomeProps) {
  // Coordonnées GPS du mécanicien à Cotonou (Atelier mobile)
  const [mechanicCoords, setMechanicCoords] = useState<{ lat: number; lng: number }>({
    lat: 6.375,
    lng: 2.420,
  });

  // Statut de service (En ligne / Hors ligne style Uber Driver)
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Demandes en attente reçues du serveur SQLite
  const [requestsList, setRequestsList] = useState<IncomingRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState<boolean>(false);

  // Intervention en cours : 3 étapes simples (1: En route, 2: Diagnostic sur place, 3: Encaissement & Clôture)
  const [activeIntervention, setActiveIntervention] = useState<{
    id: string;
    request: IncomingRequest;
    step: 1 | 2 | 3;
    diagnosticFee: number;
    paymentMethod?: "CASH" | "MOMO";
  } | null>(null);

  // Modals
  const [isCommModalOpen, setIsCommModalOpen] = useState(false);
  const [commModalTab, setCommModalTab] = useState<"chat" | "call">("chat");
  const [showEarningsModal, setShowEarningsModal] = useState(false);
  const [completedSuccessModal, setCompletedSuccessModal] = useState<{
    clientName: string;
    diagnosticFee: number;
    vehicle: string;
  } | null>(null);

  // Gains du jour (Focus 100% sur les frais de diagnostics)
  const [todayDiagnosticsCount, setTodayDiagnosticsCount] = useState<number>(4);
  const [todayEarnings, setTodayEarnings] = useState<number>(12000);
  const [diagnosticsHistory, setDiagnosticsHistory] = useState<Array<{
    id: string;
    client: string;
    vehicle: string;
    time: string;
    amount: number;
  }>>([
    { id: "d-1", client: "Sosthène Dossou", vehicle: "Voiture (Peugeot 3008)", time: "08:30", amount: 3000 },
    { id: "d-2", client: "Aïchatou Bio", vehicle: "Moto (Yamaha 125)", time: "10:15", amount: 1500 },
    { id: "d-3", client: "Jean-Baptiste G.", vehicle: "Voiture (Toyota Yaris)", time: "11:45", amount: 3000 },
    { id: "d-4", client: "Entreprise SOGEA", vehicle: "Camion Benne", time: "14:10", amount: 5000 },
  ]);

  // Audio Chime (synthétiseur Web Audio API sans fichier externe requis)
  const playAlertSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.45);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.45);
    } catch (e) {
      // Audio fallback silencieux
    }
  }, [soundEnabled]);

  // Détection des nouvelles demandes et déclenchement sonore
  const prevRequestsLength = useRef(0);
  useEffect(() => {
    if (requestsList.length > prevRequestsLength.current && !activeIntervention) {
      playAlertSound();
    }
    prevRequestsLength.current = requestsList.length;
  }, [requestsList.length, activeIntervention, playAlertSound]);

  // ---------------------------------------------------------------------------
  // 1. CHARGEMENT EN DIRECT DES DEMANDES DE DÉPANNAGE DEPUIS SQLITE
  // ---------------------------------------------------------------------------
  const loadBreakdownRequests = useCallback(async () => {
    try {
      setIsLoadingRequests(true);
      const res = await fetchBreakdownRequests("SEARCHING");
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: IncomingRequest[] = res.data.map((r: any) => {
          const cat = (r.vehicle?.type || "voiture").toLowerCase();
          const fee = DIAGNOSTIC_FEES[cat] || 3000;
          return {
            id: r.id,
            clientName: `${r.client?.user?.firstName || "Client"} ${r.client?.user?.lastName || ""}`.trim(),
            clientPhone: r.client?.user?.phone || "+22997123456",
            vehicle: r.vehicle ? `${r.vehicle.brand} ${r.vehicle.model} (${r.vehicle.plateNumber || ""})` : (r.vehicleName || "Voiture"),
            vehicleCategory: r.vehicle?.type || "Voiture",
            breakdownType: r.breakdownType || "Panne mécanique",
            location: r.addressText || "Grand Marché Dantokpa, Cotonou, Bénin",
            lat: r.latitude || 6.3685,
            lng: r.longitude || 2.4332,
            distance: "850 m",
            eta: "3 min",
            diagnosticFee: fee,
            notes: r.description || "Besoin d'un diagnostic mécanique sur place.",
          };
        });
        setRequestsList(mapped);
      } else {
        // Fallback réaliste calibré Cotonou si la base de données est vide
        setRequestsList([
          {
            id: "req-live-dantokpa",
            clientName: "Jean-Marie Kouassi",
            clientPhone: "+229 97 12 34 56",
            vehicle: "Toyota Corolla 2022 (CI-5491-EF)",
            vehicleCategory: "Voiture",
            breakdownType: "Batterie à plat & Ne démarre plus",
            location: "Grand Marché Dantokpa, Cotonou, Bénin",
            lat: 6.3685,
            lng: 2.4332,
            distance: "850 m",
            eta: "3 min",
            diagnosticFee: 3000,
            notes: "Le démarreur clique mais le moteur ne tourne pas. Présence sur le bas-côté.",
          },
        ]);
      }
    } catch (err) {
      console.warn("Erreur chargement demandes:", err);
    } finally {
      setIsLoadingRequests(false);
    }
  }, []);

  // Polling automatique toutes les 3 secondes pour écouter les demandes clients
  useEffect(() => {
    if (!isOnline) return;
    loadBreakdownRequests();
    const interval = setInterval(loadBreakdownRequests, 3500);
    return () => clearInterval(interval);
  }, [isOnline, loadBreakdownRequests]);

  // ---------------------------------------------------------------------------
  // 2. ACCEPTATION D'UNE MISSION (VERROUILLAGE DISPATCH UBER)
  // ---------------------------------------------------------------------------
  const handleAcceptMission = async (req: IncomingRequest) => {
    try {
      const res = await acceptBreakdownRequest(req.id, "mech-kone");
      const interventionId = res?.data?.id || `int-${Date.now().toString().slice(-6)}`;

      setActiveIntervention({
        id: interventionId,
        request: req,
        step: 1, // 1: En route
        diagnosticFee: req.diagnosticFee,
      });

      // Retirer de la file d'attente
      setRequestsList((prev) => prev.filter((r) => r.id !== req.id));
    } catch (err) {
      console.warn("Accept mission error:", err);
      // Fallback local instantané
      setActiveIntervention({
        id: `int-${Date.now().toString().slice(-6)}`,
        request: req,
        step: 1,
        diagnosticFee: req.diagnosticFee,
      });
      setRequestsList((prev) => prev.filter((r) => r.id !== req.id));
    }
  };

  // ---------------------------------------------------------------------------
  // 3. AVANCEMENT DU TUNNEL D'INTERVENTION (3 ÉTAPES)
  // ---------------------------------------------------------------------------
  const handleNextStep = async () => {
    if (!activeIntervention) return;

    if (activeIntervention.step === 1) {
      // Étape 1 -> Étape 2 : Le dépanneur arrive sur place
      setActiveIntervention({ ...activeIntervention, step: 2 });
      try {
        await updateInterventionStep({
          interventionId: activeIntervention.id,
          step: 3, // Synchro DB client: DIAGNOSING
          quoteAmount: activeIntervention.diagnosticFee,
        });
      } catch (e) {}
    } else if (activeIntervention.step === 2) {
      // Étape 2 -> Étape 3 : Diagnostic terminé, encaissement
      setActiveIntervention({ ...activeIntervention, step: 3 });
    } else if (activeIntervention.step === 3) {
      // Étape 3 -> Clôture & Encaissement confirmé
      const fee = activeIntervention.diagnosticFee;
      const client = activeIntervention.request.clientName;
      const vehicle = activeIntervention.request.vehicle;

      try {
        await updateInterventionStep({
          interventionId: activeIntervention.id,
          step: 5, // COMPLETED
          quoteAmount: fee,
          completePayment: true,
        });
      } catch (e) {}

      // Mettre à jour les gains du jour
      setTodayDiagnosticsCount((prev) => prev + 1);
      setTodayEarnings((prev) => prev + fee);
      setDiagnosticsHistory((prev) => [
        {
          id: `d-${Date.now()}`,
          client,
          vehicle,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          amount: fee,
        },
        ...prev,
      ]);

      // Afficher le reçu modal
      setCompletedSuccessModal({
        clientName: client,
        diagnosticFee: fee,
        vehicle,
      });

      // Libérer la mission
      setActiveIntervention(null);
    }
  };

  // ---------------------------------------------------------------------------
  // 4. DÉSISTEMENT / REJET DE LA MISSION
  // ---------------------------------------------------------------------------
  const handleCancelMission = async () => {
    if (!activeIntervention) return;
    const confirmCancel = confirm(
      "Voulez-vous annuler cette mission ?\nElle sera immédiatement re-diffusée aux autres dépanneurs disponibles sur Cotonou."
    );
    if (!confirmCancel) return;

    try {
      await cancelInterventionByMechanic(activeIntervention.id, activeIntervention.request.id);
    } catch (e) {}

    setActiveIntervention(null);
  };

  // Demande prioritaire courante affichée dans le Bottom Sheet
  const currentIncomingRequest = requestsList[0] || null;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#101B2A] select-none font-sans">
      
      {/* ===================================================================== */}
      {/* 1. CARTE INTERACTIVE PLEIN ÉCRAN LEAFLET                             */}
      {/* ===================================================================== */}
      <div className="absolute inset-0 z-0">
        <RoviaRealMap
          clientCoords={
            activeIntervention
              ? { lat: activeIntervention.request.lat, lng: activeIntervention.request.lng }
              : mechanicCoords
          }
          clientAddress={activeIntervention ? activeIntervention.request.location : "Votre position d'atelier mobile"}
          mechanics={
            activeIntervention
              ? []
              : requestsList.map((r) => ({
                  id: r.id,
                  name: r.clientName,
                  businessName: r.vehicle,
                  rating: 5.0,
                  lat: r.lat,
                  lng: r.lng,
                  distance: r.distance,
                  eta: r.eta,
                }))
          }
          selectedMechanic={
            activeIntervention
              ? {
                  id: "client-target",
                  name: activeIntervention.request.clientName,
                  businessName: activeIntervention.request.vehicle,
                  rating: 5.0,
                  lat: activeIntervention.request.lat,
                  lng: activeIntervention.request.lng,
                  distance: activeIntervention.request.distance,
                  eta: activeIntervention.request.eta,
                }
              : null
          }
          showRoute={!!activeIntervention && activeIntervention.step === 1}
          height="100%"
        />
      </div>

      {/* ===================================================================== */}
      {/* 2. HEADER FLOTTANT COMPACT & TACTILE                                 */}
      {/* ===================================================================== */}
      <header className="absolute top-3 inset-x-3 sm:inset-x-6 z-30 flex items-center justify-between gap-2 pointer-events-auto">
        {/* Identité Mécanicien */}
        <div className="flex items-center gap-2.5 bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-xl border border-slate-200">
          <div className="w-10 h-10 rounded-xl bg-[#101B2A] text-white font-black text-sm flex items-center justify-center shadow-md">
            MK
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1">
              <span className="text-xs font-black text-slate-900">{mechanicName}</span>
              <ShieldCheck className="w-3.5 h-3.5 text-[#247BCE]" />
            </div>
            <span className="text-[10px] text-slate-500 font-semibold block">Dépanneur Agréé • Cotonou</span>
          </div>
        </div>

        {/* SWITCH EN LIGNE / HORS LIGNE (STYLE UBER DRIVER) */}
        <div className="bg-white/95 backdrop-blur-md p-1 rounded-2xl shadow-xl border border-slate-200 flex items-center gap-1">
          <button
            onClick={() => setIsOnline(!isOnline)}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer active:scale-95 ${
              isOnline
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                : "bg-slate-200 text-slate-700"
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-white animate-pulse" : "bg-slate-500"}`} />
            <span>{isOnline ? "EN LIGNE" : "HORS LIGNE"}</span>
          </button>
        </div>

        {/* GAINS DU JOUR & OUTILS */}
        <div className="flex items-center gap-1.5">
          {/* Badge gains du jour (Diagnostics) */}
          <button
            onClick={() => setShowEarningsModal(true)}
            className="bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl shadow-xl border border-slate-200 flex items-center gap-2 text-left cursor-pointer hover:bg-slate-50 transition active:scale-95"
            title="Voir le détail de mes encaissements de diagnostic"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xs">
              💰
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-400 block leading-tight">Gains Diag.</span>
              <span className="text-xs font-black text-slate-900 leading-tight">
                {todayEarnings.toLocaleString()} F
              </span>
            </div>
          </button>

          {/* Son On/Off */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="w-10 h-10 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 text-slate-700 hover:text-[#247BCE] flex items-center justify-center shadow-xl transition cursor-pointer"
            title={soundEnabled ? "Couper le son des alertes" : "Activer le son des alertes"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#247BCE]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          {/* Déconnexion */}
          <button
            onClick={onLogout}
            className="w-10 h-10 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-xl transition cursor-pointer"
            title="Quitter la session"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 3. RADAR & BOTTOM SHEET D'ACTION (UBER STYLE)                         */}
      {/* ===================================================================== */}
      <div className="absolute bottom-3 inset-x-3 sm:inset-x-auto sm:left-6 sm:w-[460px] lg:w-[480px] z-30 pointer-events-auto transition-all duration-300">
        
        {/* CAS A : LE MÉCANICIEN EST HORS LIGNE */}
        {!isOnline && (
          <div className="p-5 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-slate-200 text-center space-y-3 animate-fade-in">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center text-xl">
              ⏸️
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Vous êtes en pause (Hors ligne)</h3>
              <p className="text-xs text-slate-500 mt-1">
                Passez en ligne pour recevoir immédiatement les alertes de dépannage à Cotonou.
              </p>
            </div>
            <button
              onClick={() => setIsOnline(true)}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/30 transition cursor-pointer active:scale-95"
            >
              PASSER EN LIGNE MAINTENANT
            </button>
          </div>
        )}

        {/* CAS B : EN LIGNE - EN ATTENTE D'APPEL (VEILLE RADAR) */}
        {isOnline && !activeIntervention && !currentIncomingRequest && (
          <div className="p-4 bg-[#101B2A]/95 backdrop-blur-xl text-white rounded-3xl shadow-2xl border border-slate-700 flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-3">
              <div className="relative">
                <span className="w-3.5 h-3.5 bg-emerald-500 rounded-full block animate-ping" />
                <span className="w-3.5 h-3.5 bg-emerald-500 rounded-full block absolute inset-0" />
              </div>
              <div>
                <span className="text-xs font-black text-white block">Radar ROVIA en veille active</span>
                <span className="text-[10px] text-slate-400">Positionné à Cotonou • Prêt à intervenir</span>
              </div>
            </div>
            <button
              onClick={loadBreakdownRequests}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 transition cursor-pointer"
              title="Actualiser les demandes"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingRequests ? "animate-spin text-[#38BDF8]" : ""}`} />
            </button>
          </div>
        )}

        {/* CAS C : EN LIGNE - NOUVELLE DEMANDE DE DÉPANNAGE ENTRANT (FICHE D'ACCEPTATION) */}
        {isOnline && !activeIntervention && currentIncomingRequest && (
          <div className="p-5 bg-white rounded-3xl shadow-2xl border-2 border-[#247BCE] space-y-4 animate-scale-up">
            {/* Header d'alerte */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-rose-500 rounded-full animate-ping" />
                <span className="text-xs font-black text-rose-600 uppercase tracking-wider">
                  🚨 Demande de dépannage direct
                </span>
              </div>
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#247BCE]" />
                <span>{currentIncomingRequest.distance} (~{currentIncomingRequest.eta})</span>
              </span>
            </div>

            {/* Infos du client & de la panne */}
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-slate-900 leading-tight">
                    {currentIncomingRequest.vehicle}
                  </h3>
                  <p className="text-xs text-[#F28A38] font-bold mt-0.5">
                    « {currentIncomingRequest.breakdownType} »
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Frais Diagnostic</span>
                  <span className="text-sm font-black text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-xl border border-emerald-200 inline-block">
                    {currentIncomingRequest.diagnosticFee.toLocaleString()} FCFA
                  </span>
                </div>
              </div>

              {/* Adresse précise du client */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-start gap-2 text-xs">
                <MapPin className="w-4 h-4 text-[#247BCE] flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block">{currentIncomingRequest.clientName}</strong>
                  <span className="text-slate-500 text-[11px] block">{currentIncomingRequest.location}</span>
                </div>
              </div>
            </div>

            {/* Boutons d'action : Refuser ou Accepter */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => setRequestsList((prev) => prev.slice(1))}
                className="col-span-1 py-3 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-2xl transition cursor-pointer text-center"
              >
                Ignorer
              </button>

              <button
                onClick={() => handleAcceptMission(currentIncomingRequest)}
                className="col-span-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <span>ACCEPTER LA MISSION ({currentIncomingRequest.diagnosticFee.toLocaleString()} F)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* CAS D : MISSION ACTIVE EN COURS (TUNNEL 3 ÉTAPES) */}
        {activeIntervention && (
          <div className="p-5 bg-gradient-to-br from-[#101B2A] to-[#1E3A5F] text-white rounded-3xl shadow-2xl border-2 border-[#247BCE] space-y-4 animate-scale-up">
            
            {/* Header de la mission */}
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div>
                <span className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider block">
                  Mission active • Étape {activeIntervention.step}/3
                </span>
                <h3 className="text-sm font-black text-white mt-0.5">
                  {activeIntervention.request.clientName} ({activeIntervention.request.vehicleCategory})
                </h3>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Frais Diagnostic</span>
                <span className="text-xs font-black text-emerald-400">
                  {activeIntervention.diagnosticFee.toLocaleString()} FCFA
                </span>
              </div>
            </div>

            {/* Barre de progression des 3 étapes */}
            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
              <div className={`py-1.5 px-2 rounded-xl border ${
                activeIntervention.step === 1 
                  ? "bg-[#247BCE] text-white border-blue-400 shadow-sm" 
                  : "bg-white/5 text-slate-400 border-white/10"
              }`}>
                1. En route 🛵
              </div>
              <div className={`py-1.5 px-2 rounded-xl border ${
                activeIntervention.step === 2 
                  ? "bg-[#247BCE] text-white border-blue-400 shadow-sm" 
                  : "bg-white/5 text-slate-400 border-white/10"
              }`}>
                2. Diagnostic 🔍
              </div>
              <div className={`py-1.5 px-2 rounded-xl border ${
                activeIntervention.step === 3 
                  ? "bg-emerald-600 text-white border-emerald-400 shadow-sm" 
                  : "bg-white/5 text-slate-400 border-white/10"
              }`}>
                3. Clôture 💰
              </div>
            </div>

            {/* Contenu contextualisé selon l'étape */}
            <div className="p-3.5 bg-white/10 rounded-2xl border border-white/10 space-y-2 text-xs">
              {activeIntervention.step === 1 && (
                <div>
                  <span className="text-slate-300 font-bold block mb-1">📍 Destination client :</span>
                  <p className="text-white font-medium">{activeIntervention.request.location}</p>
                  <p className="text-[11px] text-[#38BDF8] mt-1 font-semibold">
                    Panne signalée : « {activeIntervention.request.breakdownType} »
                  </p>
                </div>
              )}

              {activeIntervention.step === 2 && (
                <div>
                  <span className="text-emerald-400 font-bold block mb-1">🔍 Vous êtes sur les lieux avec le client</span>
                  <p className="text-slate-200">
                    Procédez à l&apos;inspection mécanique et au diagnostic du véhicule ({activeIntervention.request.vehicle}).
                  </p>
                </div>
              )}

              {activeIntervention.step === 3 && (
                <div className="space-y-1.5">
                  <span className="text-amber-300 font-bold block">💵 Encaissement des frais de diagnostic :</span>
                  <div className="flex justify-between items-center text-sm font-black pt-1">
                    <span>Montant dû :</span>
                    <span className="text-emerald-400 text-base">{activeIntervention.diagnosticFee.toLocaleString()} FCFA</span>
                  </div>
                  <p className="text-[10px] text-slate-300">
                    (Règlement direct par le client en espèces ou via Mobile Money).
                  </p>
                </div>
              )}
            </div>

            {/* Actions de communication (Appel & Message) */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setCommModalTab("call");
                  setIsCommModalOpen(true);
                }}
                className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow cursor-pointer active:scale-95"
                title="Appeler le client"
              >
                <Phone className="w-4 h-4" />
                <span>Appeler</span>
              </button>

              <button
                onClick={() => {
                  setCommModalTab("chat");
                  setIsCommModalOpen(true);
                }}
                className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow cursor-pointer active:scale-95"
                title="Envoyer un message au client"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message</span>
              </button>

              {/* Bouton GPS Google Maps externe */}
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${activeIntervention.request.lat},${activeIntervention.request.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 transition cursor-pointer"
                title="Guidage GPS externe"
              >
                <Compass className="w-4 h-4 text-[#38BDF8]" />
                <span className="hidden sm:inline">GPS</span>
              </a>
            </div>

            {/* Bouton d'avancement de l'étape */}
            <div className="pt-1 space-y-2">
              <button
                onClick={handleNextStep}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-[#247BCE] to-[#F28A38] hover:opacity-95 text-white font-black text-xs rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                {activeIntervention.step === 1 && (
                  <>
                    <span>Je suis arrivé sur place 📍</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
                {activeIntervention.step === 2 && (
                  <>
                    <span>Diagnostic terminé ›</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
                {activeIntervention.step === 3 && (
                  <>
                    <span>Diagnostic Encaissé &amp; Clôturer la mission ✓</span>
                    <Check className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Désistement si en route */}
              {activeIntervention.step === 1 && (
                <button
                  onClick={handleCancelMission}
                  className="w-full py-2 text-[11px] text-rose-400 hover:text-rose-300 font-semibold transition cursor-pointer text-center"
                >
                  Se désister / Rejeter la mission
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 4. MODAL COMMUNICATION DIRECTE (CHAT & APPEL)                         */}
      {/* ===================================================================== */}
      {activeIntervention && (
        <RoviaCommunicationModal
          isOpen={isCommModalOpen}
          onClose={() => setIsCommModalOpen(false)}
          interventionId={activeIntervention.id}
          currentUserRole="MECHANIC"
          recipientName={activeIntervention.request.clientName}
          recipientPhone={activeIntervention.request.clientPhone}
          recipientRoleTitle="Client ROVIA"
          vehicleInfo={activeIntervention.request.vehicle}
          initialTab={commModalTab}
        />
      )}

      {/* ===================================================================== */}
      {/* 5. MODAL RÉCAPITULATIF DES ENCAISSEMENTS DU JOUR                       */}
      {/* ===================================================================== */}
      {showEarningsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-lg">
                  💰
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Encaissements Diagnostic</h3>
                  <span className="text-[10px] text-slate-500 font-bold">Activité du jour • Cotonou</span>
                </div>
              </div>
              <button
                onClick={() => setShowEarningsModal(false)}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Total du jour */}
            <div className="p-4 bg-gradient-to-br from-[#101B2A] to-[#1E3A5F] text-white rounded-2xl shadow-md flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-300 font-bold block">Total Encaissé Aujourd&apos;hui</span>
                <span className="text-2xl font-black text-emerald-400">{todayEarnings.toLocaleString()} FCFA</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Diagnostics réalisés</span>
                <span className="text-lg font-black text-white">{todayDiagnosticsCount}</span>
              </div>
            </div>

            {/* Historique du jour */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                Détail des diagnostics
              </h4>
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {diagnosticsHistory.map((item) => (
                  <div key={item.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <strong className="text-slate-900 block">{item.client}</strong>
                      <span className="text-[10px] text-slate-500">{item.vehicle} • {item.time}</span>
                    </div>
                    <span className="font-black text-emerald-600 text-xs">
                      +{item.amount.toLocaleString()} F
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setShowEarningsModal(false)}
              className="w-full py-3 bg-[#101B2A] text-white text-xs font-black rounded-2xl cursor-pointer hover:bg-slate-800 transition"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. MODAL DE CÉLÉBRATION DE FIN DE MISSION                            */}
      {/* ===================================================================== */}
      {completedSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 text-center space-y-4 shadow-2xl border border-slate-200 animate-scale-up">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-3xl shadow-lg">
              ✓
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Diagnostic Validé &amp; Encaissé
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-2">
                +{completedSuccessModal.diagnosticFee.toLocaleString()} FCFA
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Mission terminée pour <strong>{completedSuccessModal.clientName}</strong> ({completedSuccessModal.vehicle}).
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 text-left space-y-1">
              <div className="flex justify-between">
                <span>Prestation :</span>
                <strong className="text-slate-900">Diagnostic sur place</strong>
              </div>
              <div className="flex justify-between">
                <span>Déplacement :</span>
                <strong className="text-emerald-600">OFFERT (0 F)</strong>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Montant perçu :</span>
                <span>{completedSuccessModal.diagnosticFee.toLocaleString()} FCFA</span>
              </div>
            </div>

            <button
              onClick={() => setCompletedSuccessModal(null)}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/30 transition cursor-pointer active:scale-95"
            >
              PRÊT POUR LA PROCHAINE DEMANDE
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
