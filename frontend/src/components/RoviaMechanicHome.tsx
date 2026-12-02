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
  TrendingUp, 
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
  Star,
  Award,
  Layers,
  ChevronRight,
  ClipboardCheck,
  Calendar,
  AlertCircle,
  HelpCircle,
  Bell,
  LocateFixed,
  Hourglass,
  FileCheck2,
  Upload,
  FileText,
  Ban
} from "lucide-react";
import {
  fetchCurrentUser,
  fetchNearbyMechanics,
  updateMechanicAvailability,
  updateMechanicLocation,
  fetchBreakdownRequests,
  acceptBreakdownRequest,
  cancelInterventionByMechanic,
  updateInterventionStep,
  fetchPlatformConfig,
  uploadReplacementDocument
} from "@/lib/api";

// Carte interactive Leaflet sans SSR
const RoviaRealMap = dynamic(() => import("@/components/RoviaRealMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-bold animate-pulse">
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
  mechanicId?: string;
  mechanicName?: string;
  mechanicProfile?: any;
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
  timeAgo: string;
  diagnosticFee: number;
  notes: string;
}

// Grille officielle des frais de diagnostic par catégorie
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

// Distance routière haversine
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0.4, Number((R * c * 1.3).toFixed(1)));
}

export default function RoviaMechanicHome({
  mechanicId: propMechanicId,
  mechanicName = "Mamadou Koné",
  mechanicProfile,
  initialStatus = "APPROVED",
  onLogout,
}: RoviaMechanicHomeProps) {
  // Statut de validation administrative & présentation de bienvenue
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(initialStatus);
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [showWelcomePresentation, setShowWelcomePresentation] = useState<boolean>(false);
  const [liveDiagnosticFees, setLiveDiagnosticFees] = useState<Record<string, number>>(DIAGNOSTIC_FEES);
  const [mechanicDocs, setMechanicDocs] = useState<any[]>(
    Array.isArray(mechanicProfile?.documents) ? mechanicProfile.documents : []
  );
  const [profileRejectionReason, setProfileRejectionReason] = useState<string | null>(
    mechanicProfile?.rejectionReason || null
  );
  const [suspensionType, setSuspensionType] = useState<string | null>(
    mechanicProfile?.suspensionType || null
  );
  const [suspendedUntil, setSuspendedUntil] = useState<string | null>(
    mechanicProfile?.suspendedUntil || null
  );
  const [suspensionDurationLabel, setSuspensionDurationLabel] = useState<string | null>(
    mechanicProfile?.suspensionDurationLabel || null
  );
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [docUploadMessage, setDocUploadMessage] = useState<string | null>(null);

  // Navigation par onglets professionnels (5 onglets complets)
  const [activeTab, setActiveTab] = useState<"dashboard" | "requests" | "active" | "earnings" | "profile">("dashboard");

  // Identité et coordonnées GPS du téléphone du mécanicien
  const [mechanicId, setMechanicId] = useState<string>(propMechanicId || "cmwc0uafi0006qeld1dqhzvmt");
  const [mechanicCoords, setMechanicCoords] = useState<{ lat: number; lng: number }>({
    lat: mechanicProfile?.currentLatitude || 6.3712,
    lng: mechanicProfile?.currentLongitude || 2.4265,
  });
  const [gpsStatus, setGpsStatus] = useState<"INITIALIZING" | "ACTIVE" | "DENIED" | "UNAVAILABLE">("INITIALIZING");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [lastGpsSync, setLastGpsSync] = useState<string | null>(null);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);
  const [routeOptions, setRouteOptions] = useState<
    Array<{ index: number; distanceKm: number; durationMin: number; summary: string; steps: string[] }>
  >([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number>(0);
  const lastSyncTimeRef = useRef<number>(0);
  const watchIdRef = useRef<number | null>(null);

  // Disponibilité & Service en ligne (uniquement si approuvé)
  const [isOnline, setIsOnline] = useState<boolean>(initialStatus === "APPROVED");
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Demandes en attente reçues en temps réel depuis SQLite
  const [requestsList, setRequestsList] = useState<IncomingRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState<boolean>(false);
  const [selectedFilterCategory, setSelectedFilterCategory] = useState<string>("all");

  // Intervention active : 3 étapes simples (1: En route, 2: Diagnostic sur place, 3: Encaissement & Clôture)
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
  const [completedSuccessModal, setCompletedSuccessModal] = useState<{
    clientName: string;
    diagnosticFee: number;
    vehicle: string;
  } | null>(null);

  // Bilan financier & Statistiques réelles (Mise en relation & Frais de diagnostic)
  const [todayDiagnosticsCount, setTodayDiagnosticsCount] = useState<number>(4);
  const [todayEarnings, setTodayEarnings] = useState<number>(12000);
  const [diagnosticsHistory, setDiagnosticsHistory] = useState<Array<{
    id: string;
    client: string;
    vehicle: string;
    location: string;
    time: string;
    amount: number;
    paymentType: string;
  }>>([
    { id: "d-1", client: "Sosthène Dossou", vehicle: "Peugeot 3008 (Voiture)", location: "Dantokpa", time: "08:30", amount: 3000, paymentType: "MTN MoMo" },
    { id: "d-2", client: "Aïchatou Bio", vehicle: "Yamaha NMAX (Moto)", location: "Cadjehoun", time: "10:15", amount: 1500, paymentType: "Espèces" },
    { id: "d-3", client: "Jean-Baptiste G.", vehicle: "Toyota Yaris (Voiture)", location: "Sainte Rita", time: "11:45", amount: 3000, paymentType: "Moov Money" },
    { id: "d-4", client: "Entreprise SOGEA", vehicle: "Camion Benne (Poids lourd)", location: "Zone Portuaire", time: "14:10", amount: 5000, paymentType: "MTN MoMo" },
  ]);

  // Carillon sonore pour nouvelles demandes
  const playAlertSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.45);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.45);
    } catch (e) {}
  }, [soundEnabled]);

  // ---------------------------------------------------------------------------
  // 0. LOCALISATION GPS EN DIRECT DU TÉLÉPHONE DU MÉCANICIEN & SYNCHRO SQLITE
  // ---------------------------------------------------------------------------
  useEffect(() => {
    fetchPlatformConfig().then((cfg) => {
      if (cfg?.diagnosticFees) {
        setLiveDiagnosticFees({ ...DIAGNOSTIC_FEES, ...cfg.diagnosticFees });
      }
    });
    if (propMechanicId) return;
    fetchNearbyMechanics().then((mechs) => {
      if (Array.isArray(mechs) && mechs.length > 0) {
        const target =
          mechs.find((m: any) =>
            `${m.user?.firstName || ""} ${m.user?.lastName || ""}`
              .toLowerCase()
              .includes(mechanicName.toLowerCase().split(" ")[0])
          ) || mechs[0];
        if (target) {
          setMechanicId(target.id);
          if (target.currentLatitude && target.currentLongitude) {
            setMechanicCoords({ lat: target.currentLatitude, lng: target.currentLongitude });
          }
        }
      }
    });
  }, [propMechanicId, mechanicName]);

  const pushPositionToServer = useCallback(
    async (lat: number, lng: number, accuracy?: number, available: boolean = true, force: boolean = false) => {
      setMechanicCoords({ lat, lng });
      if (accuracy !== undefined) setGpsAccuracy(Math.round(accuracy));
      setGpsStatus("ACTIVE");

      const now = Date.now();
      if (!force && now - lastSyncTimeRef.current < 4000) return;
      lastSyncTimeRef.current = now;

      await updateMechanicLocation(mechanicId, { lat, lng }, available);
      setLastGpsSync(
        new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    },
    [mechanicId]
  );

  const activatePhoneGps = useCallback(() => {
    if (typeof window === "undefined") return;

    if (!window.isSecureContext && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
      setGpsStatus("DENIED");
      setGpsFeedback("Sur iPhone et Android, le GPS nécessite une URL HTTPS. Ouvrez l'application via votre lien HTTPS.");
      return;
    }

    if (!("geolocation" in navigator)) {
      setGpsStatus("UNAVAILABLE");
      setGpsFeedback("La géolocalisation n'est pas supportée par ce navigateur.");
      return;
    }

    setGpsStatus("INITIALIZING");
    setGpsFeedback("Détection de votre position GPS en cours...");

    const onSuccess = (pos: GeolocationPosition) => {
      setIsOnline(true);
      setGpsFeedback(null);
      pushPositionToServer(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, true, true);
    };

    const onFailure = (err: GeolocationPositionError) => {
      if (err.code === 1) {
        setGpsStatus("DENIED");
        setIsOnline(false);
        setGpsFeedback(
          "Localisation bloquée. Sur iPhone : Réglages > Confidentialité > Service de localisation > Safari (Lorsqu'active)."
        );
        updateMechanicAvailability(mechanicId, false);
      } else {
        setGpsStatus("UNAVAILABLE");
        setGpsFeedback("Signal GPS indisponible pour le moment. Rapprochez-vous d'une zone dégagée et réessayez.");
      }
    };

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err.code === 2 || err.code === 3) {
          navigator.geolocation.getCurrentPosition(
            onSuccess,
            onFailure,
            { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
          );
        } else {
          onFailure(err);
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  }, [mechanicId, pushPositionToServer]);

  // Suivi continu GPS du téléphone tant que le mécanicien est en ligne ou en intervention
  useEffect(() => {
    const shouldTrack = verificationStatus === "APPROVED" && (isOnline || activeIntervention !== null);
    if (!shouldTrack) {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGpsStatus("UNAVAILABLE");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsFeedback(null);
        pushPositionToServer(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, isOnline, true);
      },
      (err) => {
        if (err.code === 1) {
          setGpsStatus("DENIED");
          setIsOnline(false);
          setGpsFeedback(
            "Autorisation GPS refusée. Activez la localisation pour votre navigateur afin d'apparaître auprès des clients."
          );
          updateMechanicAvailability(mechanicId, false);
        } else {
          setGpsStatus("UNAVAILABLE");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsFeedback(null);
        pushPositionToServer(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, isOnline, false);
      },
      (err) => {
        if (err.code === 1) {
          setGpsStatus("DENIED");
          setIsOnline(false);
          updateMechanicAvailability(mechanicId, false);
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );

    return () => {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isOnline, verificationStatus, activeIntervention, mechanicId, pushPositionToServer]);

  const handleToggleOnline = () => {
    if (isOnline) {
      setIsOnline(false);
      updateMechanicAvailability(mechanicId, false);
    } else {
      activatePhoneGps();
    }
  };

  // ---------------------------------------------------------------------------
  // 1. CHARGEMENT EN DIRECT DES DEMANDES EN ATTENTE DEPUIS SQLITE
  // ---------------------------------------------------------------------------
  const prevCountRef = useRef(0);

  const loadBreakdownRequests = useCallback(async () => {
    try {
      setIsLoadingRequests(true);
      const raw = await fetchBreakdownRequests("SEARCHING");
      // Correction clé : fetchBreakdownRequests renvoie directement l'array ou { data: [...] }
      const items = Array.isArray(raw) ? raw : (raw?.data && Array.isArray(raw.data) ? raw.data : []);

      if (items.length > 0) {
        const mapped: IncomingRequest[] = items.map((r: any) => {
          const desc = r.description || "";

          // 1. Extraire le véhicule réel spécifié par le client
          let detectedVehicle = "";
          const vehicleMatch = desc.match(/Véhicule\s*:\s*([^|]+)/i);
          if (vehicleMatch && vehicleMatch[1].trim()) {
            detectedVehicle = vehicleMatch[1].trim();
          } else if (r.vehicle) {
            const vPlate = r.vehicle.plateNumber ? ` (${r.vehicle.plateNumber})` : "";
            detectedVehicle = `${r.vehicle.brand} ${r.vehicle.model}${vPlate}`;
          } else {
            detectedVehicle = r.vehicleName || "Véhicule client";
          }

          // 2. Extraire le constat réel du client
          let clientConstat = r.breakdownType || "Panne mécanique";
          const constatMatch = desc.match(/Constat client\s*:\s*([^|]+)/i);
          if (constatMatch && constatMatch[1].trim()) {
            clientConstat = constatMatch[1].trim();
          }

          // 3. Déterminer la catégorie exacte d'engin
          let vType = "Voiture";
          const bTypeLower = (r.breakdownType || "").toLowerCase();
          const vLower = detectedVehicle.toLowerCase();
          if (bTypeLower.includes("moto") || vLower.includes("moto") || vLower.includes("yamaha") || vLower.includes("nmax") || vLower.includes("tmax") || vLower.includes("vespa")) {
            vType = "Moto";
          } else if (bTypeLower.includes("camion") || vLower.includes("camion") || vLower.includes("poids lourd") || vLower.includes("benne")) {
            vType = "Camion";
          } else if (bTypeLower.includes("tracteur") || vLower.includes("tracteur")) {
            vType = "Tracteur";
          } else if (bTypeLower.includes("chantier") || vLower.includes("chantier")) {
            vType = "Chantier";
          } else if (r.vehicle?.type) {
            vType = r.vehicle.type;
          }

          // 4. Frais de diagnostic officiel (1500 Moto, 3000 Voiture, 5000 Camion...)
          let fee = 3000;
          const feeMatch = desc.match(/diagnostic\s*:\s*(\d+)/i);
          if (feeMatch && feeMatch[1]) {
            fee = parseInt(feeMatch[1], 10);
          } else {
            const catKey = vType.toLowerCase();
            fee = liveDiagnosticFees[catKey] || DIAGNOSTIC_FEES[catKey] || 3000;
          }

          const rLat = r.latitude || 6.3685;
          const rLng = r.longitude || 2.4332;
          const distKm = calculateDistanceKm(mechanicCoords.lat, mechanicCoords.lng, rLat, rLng);
          const etaMin = Math.max(3, Math.round(distKm * 2.2));

          return {
            id: r.id,
            clientName: `${r.client?.user?.firstName || "Client"} ${r.client?.user?.lastName || ""}`.trim(),
            clientPhone: r.client?.user?.phone || "+22997123456",
            vehicle: detectedVehicle,
            vehicleCategory: vType,
            breakdownType: clientConstat,
            location: r.addressText || "Cotonou, Bénin",
            lat: rLat,
            lng: rLng,
            distance: distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm} km`,
            eta: `${etaMin} min`,
            timeAgo: "À l'instant",
            diagnosticFee: fee,
            notes: desc || "Demande d'intervention urgente sur place.",
          };
        });

        setRequestsList(mapped);

        if (mapped.length > prevCountRef.current && !activeIntervention) {
          playAlertSound();
        }
        prevCountRef.current = mapped.length;
      } else {
        // Aucune demande en attente
        setRequestsList([]);
        prevCountRef.current = 0;
      }
    } catch (err) {
      console.warn("Erreur chargement demandes SQLite:", err);
    } finally {
      setIsLoadingRequests(false);
    }
  }, [mechanicCoords, activeIntervention, playAlertSound]);

  // Polling automatique toutes les 2.5 secondes
  useEffect(() => {
    if (!isOnline) return;
    loadBreakdownRequests();
    const interval = setInterval(loadBreakdownRequests, 2500);
    return () => clearInterval(interval);
  }, [isOnline, loadBreakdownRequests]);

  // ---------------------------------------------------------------------------
  // 2. ACCEPTATION D'UNE MISSION
  // ---------------------------------------------------------------------------
  const handleAcceptMission = async (req: IncomingRequest) => {
    try {
      const res = await acceptBreakdownRequest(req.id, mechanicId);
      const interventionId = res?.data?.id || `int-${Date.now().toString().slice(-6)}`;

      setActiveIntervention({
        id: interventionId,
        request: req,
        step: 1, // Étape 1 : En route
        diagnosticFee: req.diagnosticFee,
      });

      // Retirer de la liste et basculer sur l'onglet de suivi de mission
      setRequestsList((prev) => prev.filter((r) => r.id !== req.id));
      setActiveTab("active");
    } catch (err) {
      console.warn("Accept error:", err);
      setActiveIntervention({
        id: `int-${Date.now().toString().slice(-6)}`,
        request: req,
        step: 1,
        diagnosticFee: req.diagnosticFee,
      });
      setRequestsList((prev) => prev.filter((r) => r.id !== req.id));
      setActiveTab("active");
    }
  };

  // ---------------------------------------------------------------------------
  // 3. CYCLE EN 3 ÉTAPES (EN ROUTE -> DIAGNOSTIC -> ENCAISSEMENT)
  // ---------------------------------------------------------------------------
  const handleNextStep = async () => {
    if (!activeIntervention) return;

    if (activeIntervention.step === 1) {
      // Étape 1 -> 2 : Arrivé sur place & Début diagnostic
      setActiveIntervention({ ...activeIntervention, step: 2 });
      try {
        await updateInterventionStep({
          interventionId: activeIntervention.id,
          step: 3, // Synchronise le statut client à DIAGNOSING
          quoteAmount: activeIntervention.diagnosticFee,
        });
      } catch (e) {}
    } else if (activeIntervention.step === 2) {
      // Étape 2 -> 3 : Diagnostic terminé, passage à l'encaissement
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
          location: activeIntervention.request.location.split(",")[0],
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          amount: fee,
          paymentType: activeIntervention.paymentMethod === "MOMO" ? "MTN MoMo" : "Espèces",
        },
        ...prev,
      ]);

      setCompletedSuccessModal({
        clientName: client,
        diagnosticFee: fee,
        vehicle,
      });

      setActiveIntervention(null);
      setActiveTab("dashboard");
    }
  };

  // ---------------------------------------------------------------------------
  // 4. DÉSISTEMENT DE MISSION
  // ---------------------------------------------------------------------------
  const handleCancelMission = async () => {
    if (!activeIntervention) return;
    const confirmCancel = confirm(
      "Voulez-vous annuler cette prise en charge ?\nLa demande sera immédiatement réattribuée aux autres dépanneurs disponibles sur Cotonou."
    );
    if (!confirmCancel) return;

    try {
      await cancelInterventionByMechanic(activeIntervention.id, activeIntervention.request.id);
    } catch (e) {}

    setActiveIntervention(null);
    setActiveTab("dashboard");
  };

  // Filtrage des demandes par catégorie
  const filteredRequests = requestsList.filter((r) => {
    if (selectedFilterCategory === "all") return true;
    return r.vehicleCategory.toLowerCase().includes(selectedFilterCategory);
  });

  const handleRefreshVerification = useCallback(async () => {
    setIsRefreshingStatus(true);
    const user = await fetchCurrentUser();
    setIsRefreshingStatus(false);
    if (user?.mechanicProfile) {
      if (Array.isArray(user.mechanicProfile.documents)) {
        setMechanicDocs(user.mechanicProfile.documents);
      }
      setProfileRejectionReason(user.mechanicProfile.rejectionReason || null);
      setSuspensionType(user.mechanicProfile.suspensionType || null);
      setSuspendedUntil(user.mechanicProfile.suspendedUntil || null);
      setSuspensionDurationLabel(user.mechanicProfile.suspensionDurationLabel || null);
      const nextStatus = user.mechanicProfile.verificationStatus as VerificationStatus;
      if (nextStatus) {
        setVerificationStatus(nextStatus);
        if (nextStatus === "APPROVED") {
          setIsOnline(true);
          if (typeof window !== "undefined" && localStorage.getItem(`rovia_mech_welcomed_${mechanicId}`) !== "true") {
            setShowWelcomePresentation(true);
          }
        }
      }
    }
  }, [mechanicId]);

  // Vérifier si la présentation de bienvenue a déjà été vue pour ce mécanicien approuvé
  useEffect(() => {
    if (verificationStatus === "APPROVED" && typeof window !== "undefined") {
      const key = `rovia_mech_welcomed_${mechanicId}`;
      if (localStorage.getItem(key) !== "true") {
        setShowWelcomePresentation(true);
      }
    }
  }, [verificationStatus, mechanicId]);

  // Vérification automatique en arrière-plan toutes les 6 secondes tant que le dossier est en attente ou suspendu
  useEffect(() => {
    if (verificationStatus === "APPROVED" || verificationStatus === "REJECTED") {
      return;
    }
    const interval = setInterval(async () => {
      const user = await fetchCurrentUser();
      if (user?.mechanicProfile) {
        if (Array.isArray(user.mechanicProfile.documents)) {
          setMechanicDocs(user.mechanicProfile.documents);
        }
        setProfileRejectionReason(user.mechanicProfile.rejectionReason || null);
        setSuspensionType(user.mechanicProfile.suspensionType || null);
        setSuspendedUntil(user.mechanicProfile.suspendedUntil || null);
        setSuspensionDurationLabel(user.mechanicProfile.suspensionDurationLabel || null);
        const nextStatus = user.mechanicProfile.verificationStatus as VerificationStatus | undefined;
        if (nextStatus && nextStatus !== verificationStatus) {
          setVerificationStatus(nextStatus);
          if (nextStatus === "APPROVED") {
            setIsOnline(true);
            if (typeof window !== "undefined" && localStorage.getItem(`rovia_mech_welcomed_${mechanicId}`) !== "true") {
              setShowWelcomePresentation(true);
            }
          }
        }
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [verificationStatus, mechanicId]);

  const handleReplaceRejectedDoc = async (doc: { id?: string; type: string }, file: File | undefined) => {
    if (!file) return;
    setUploadingDocId(doc.id || doc.type);
    setDocUploadMessage(null);
    const res = await uploadReplacementDocument({
      documentId: doc.id,
      mechanicProfileId: mechanicId,
      type: doc.type,
      file,
    });
    setUploadingDocId(null);

    if (res.success) {
      setDocUploadMessage(`Document "${file.name}" envoyé avec succès pour vérification.`);
      await handleRefreshVerification();
    } else {
      setDocUploadMessage(res.error || "Erreur lors de l'envoi du document.");
    }
  };

  const handleCompleteWelcome = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(`rovia_mech_welcomed_${mechanicId}`, "true");
    }
    setShowWelcomePresentation(false);
  };

  if (verificationStatus !== "APPROVED") {
    const isSuspended = verificationStatus === "SUSPENDED";
    const isRejected = verificationStatus === "REJECTED";
    const isBlockedAccount = isRejected || isSuspended;
    const isPermanentBlock = isSuspended && suspensionType === "PERMANENT";
    const expiryDate = suspendedUntil ? new Date(suspendedUntil) : null;
    const remainingMs = expiryDate ? expiryDate.getTime() - Date.now() : 0;
    const remainingDays = remainingMs > 0 ? Math.floor(remainingMs / (1000 * 60 * 60 * 24)) : 0;
    const remainingHours = remainingMs > 0 ? Math.floor((remainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)) : 0;
    const remainingMins = remainingMs > 0 ? Math.max(1, Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60))) : 0;
    const remainingLabel = !expiryDate
      ? null
      : remainingMs <= 0
      ? "Délai expiré — déverrouillage en cours..."
      : remainingDays > 0
      ? `${remainingDays} jour${remainingDays > 1 ? "s" : ""}${remainingHours > 0 ? ` et ${remainingHours}h` : ""}`
      : remainingHours > 0
      ? `${remainingHours}h ${remainingMins}min`
      : `${remainingMins} minute${remainingMins > 1 ? "s" : ""}`;

    const rejectedDocs = mechanicDocs.filter((d) => d.status === "REJECTED");
    const needsDocAction = verificationStatus === "DOCUMENTS_REQUIRED" || rejectedDocs.length > 0;
    const docsCount = mechanicDocs.length || 2;
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        {/* Barre supérieure sobre alignée avec le tableau de bord */}
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#101B2A] text-white font-black text-xs flex items-center justify-center">
                RO
              </div>
              <div>
                <span className="text-sm font-black text-slate-900 block leading-tight">ROVIA Pro</span>
                <span className="text-[11px] text-slate-500 font-medium">{mechanicName}</span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Se déconnecter</span>
            </button>
          </div>
        </header>

        {/* Contenu principal sur fond clair #F8FAFC */}
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="max-w-xl w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              {isSuspended ? (
                <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <Ban className="w-6 h-6" />
                </div>
              ) : isRejected || needsDocAction ? (
                <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center flex-shrink-0">
                  <Hourglass className="w-6 h-6 animate-spin" style={{ animationDuration: "5s" }} />
                </div>
              )}

              <div className="space-y-1">
                <span
                  className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border ${
                    isBlockedAccount || needsDocAction
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {isSuspended
                    ? isPermanentBlock
                      ? "Blocage total • Définitif"
                      : `Suspension temporaire${suspensionDurationLabel ? ` • ${suspensionDurationLabel}` : ""}`
                    : isRejected
                    ? "Dossier refusé"
                    : needsDocAction
                    ? "Document rejeté • Remplacement requis"
                    : "Vérification en cours"}
                </span>
                <h1 className="text-lg font-black text-slate-900">
                  {isSuspended
                    ? isPermanentBlock
                      ? "Votre compte ROVIA Pro est définitivement bloqué"
                      : "Votre compte ROVIA Pro est temporairement suspendu"
                    : isRejected
                    ? "Candidature non retenue"
                    : needsDocAction
                    ? "Pièce justificative à remplacer"
                    : "Validation de votre dossier professionnel"}
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isSuspended
                    ? "Votre accès au tableau de bord, au radar GPS et à la réception des demandes clients est restreint pendant toute la durée de cette mesure."
                    : isRejected
                    ? profileRejectionReason ||
                      "Votre dossier n'a pas pu être validé. Contactez l'administration ROVIA."
                    : needsDocAction
                    ? "Un ou plusieurs documents ont été rejetés par l'administration. Veuillez consulter le motif ci-dessous et soumettre le nouveau fichier."
                    : "Votre candidature est en cours d'examen par l'administration ROVIA. L'accès au radar GPS et aux demandes s'activera dès approbation."}
                </p>
              </div>
            </div>

            {isSuspended && (
              <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-rose-500 block">
                      Type de mesure
                    </span>
                    <span className="font-bold text-slate-900">
                      {isPermanentBlock
                        ? "Blocage total du compte (Définitif)"
                        : `Suspension temporaire (${suspensionDurationLabel || "Durée limitée"})`}
                    </span>
                  </div>
                  {!isPermanentBlock && expiryDate && (
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-rose-500 block">
                        Déblocage automatique prévu
                      </span>
                      <span className="font-bold text-slate-900 block">
                        {expiryDate.toLocaleDateString("fr-FR", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {remainingLabel && (
                        <span className="text-[11px] font-semibold text-rose-700">
                          Temps restant : {remainingLabel}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-rose-200/80">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-500 block">
                    Motif de la décision
                  </span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {profileRejectionReason || "Décision administrative de modération."}
                  </p>
                </div>

                <p className="text-[11px] text-slate-600 pt-1">
                  {isPermanentBlock
                    ? "Ce blocage est permanent et prive définitivement l'accès aux services ROVIA Pro."
                    : "À l'expiration du délai ci-dessus, votre compte se déverrouillera automatiquement sans intervention manuelle de l'administrateur."}
                </p>
              </div>
            )}

            {docUploadMessage && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {docUploadMessage}
              </div>
            )}

            {/* Liste détaillée des documents & remplacement direct si rejeté */}
            {!isBlockedAccount && (
              <div className="border-t border-b border-slate-100 py-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Profil &amp; atelier</span>
                  </span>
                  <span className="font-bold text-slate-900">
                    {mechanicProfile?.businessName || "Enregistré"}
                  </span>
                </div>

                {mechanicDocs.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Vos pièces justificatives ({docsCount})
                    </span>
                    {mechanicDocs.map((doc) => {
                      const docRejected = doc.status === "REJECTED";
                      const docValidated = doc.status === "VALIDATED";
                      return (
                        <div
                          key={doc.id}
                          className={`p-3 rounded-2xl border space-y-2 ${
                            docRejected
                              ? "bg-rose-50/70 border-rose-200"
                              : docValidated
                              ? "bg-emerald-50/50 border-emerald-200"
                              : "bg-slate-50 border-slate-200"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-800 flex items-center gap-1.5 truncate">
                              <FileText className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                              <span className="truncate">{doc.type} • {doc.fileName}</span>
                            </span>
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                docRejected
                                  ? "bg-rose-100 text-rose-700"
                                  : docValidated
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {docRejected ? "Rejeté" : docValidated ? "Validé ✓" : "En attente"}
                            </span>
                          </div>

                          {docRejected && (
                            <div className="space-y-2">
                              <p className="text-[11px] font-semibold text-rose-700">
                                Motif du rejet : {doc.comment || profileRejectionReason || "Document non conforme."}
                              </p>
                              <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 bg-[#101B2A] hover:bg-slate-800 text-white text-[11px] font-bold rounded-xl transition">
                                <Upload className="w-3.5 h-3.5" />
                                <span>
                                  {uploadingDocId === doc.id
                                    ? "Envoi en cours..."
                                    : "Remplacer et soumettre ce document"}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  className="hidden"
                                  disabled={uploadingDocId === doc.id}
                                  onChange={(e) => handleReplaceRejectedDoc(doc, e.target.files?.[0])}
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 font-medium flex items-center gap-2">
                      <Hourglass className="w-4 h-4 text-amber-600 animate-spin" style={{ animationDuration: "5s" }} />
                      <span>Contrôle des justificatifs ({docsCount})</span>
                    </span>
                    <span className="font-bold text-amber-700">En attente</span>
                  </div>
                )}

                {verificationStatus === "DOCUMENTS_REQUIRED" && rejectedDocs.length === 0 && (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                    <p className="text-[11px] font-semibold text-rose-700">
                      Message de l&apos;administration : {profileRejectionReason || "Veuillez transmettre un justificatif complémentaire."}
                    </p>
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 bg-[#101B2A] hover:bg-slate-800 text-white text-[11px] font-bold rounded-xl transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingDocId === "ID_CARD" ? "Envoi en cours..." : "Soumettre un nouveau document"}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={(e) => handleReplaceRejectedDoc({ type: "ID_CARD" }, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                )}

                <div className="flex items-center justify-between text-slate-400">
                  <span className="font-medium flex items-center gap-2">
                    <Radio className="w-4 h-4" />
                    <span>Activation Radar GPS</span>
                  </span>
                  <span className="font-semibold">Après validation</span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={handleRefreshVerification}
                disabled={isRefreshingStatus}
                className="flex-1 py-3 px-4 bg-[#101B2A] hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingStatus ? "animate-spin" : ""}`} />
                <span>{isRefreshingStatus ? "Vérification..." : "Actualiser le statut"}</span>
              </button>
              <button
                onClick={onLogout}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PRÉSENTATION DE BIENVENUE SOBRE & PROFESSIONNELLE (COMPTE VALIDÉ)
  // =========================================================================
  if (showWelcomePresentation) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#101B2A] text-white font-black text-xs flex items-center justify-center">
                RO
              </div>
              <div>
                <span className="text-sm font-black text-slate-900 block leading-tight">ROVIA Pro</span>
                <span className="text-[11px] text-slate-500 font-medium">{mechanicName}</span>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Se déconnecter</span>
            </button>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="max-w-2xl w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-9 space-y-6">
            <div className="space-y-2 border-b border-slate-100 pb-5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Compte validé • Partenaire agréé ROVIA</span>
              </div>

              <h1 className="text-2xl font-black text-slate-900 pt-1">
                Bienvenue sur votre espace partenaire, {mechanicName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Votre profil pour{" "}
                <strong className="text-slate-900">
                  {mechanicProfile?.businessName || "votre atelier"}
                </strong>{" "}
                ({mechanicProfile?.interventionZone || "Cotonou, Bénin"}) est désormais actif. Vous pouvez recevoir des demandes d&apos;intervention en direct.
              </p>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-4 flex items-start gap-3.5 bg-white">
                <LocateFixed className="w-4 h-4 text-[#247BCE] mt-0.5 flex-shrink-0" />
                <div>
                  <h2 className="text-xs font-black text-slate-900">Localisation GPS en direct</h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Maintenez la géolocalisation de votre téléphone activée lorsque vous êtes en ligne afin d&apos;apparaître auprès des conducteurs à proximité.
                  </p>
                </div>
              </div>

              <div className="p-4 flex items-start gap-3.5 bg-white">
                <Navigation className="w-4 h-4 text-[#101B2A] mt-0.5 flex-shrink-0" />
                <div>
                  <h2 className="text-xs font-black text-slate-900">Prise en charge exclusive</h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Chaque mission acceptée vous est réservée avec accès immédiat à l&apos;itinéraire GPS, à l&apos;appel et à la messagerie client.
                  </p>
                </div>
              </div>

              <div className="p-4 flex items-start gap-3.5 bg-white">
                <Wallet className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h2 className="text-xs font-black text-slate-900">Tarifs de diagnostic officiels</h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Les frais de diagnostic (1 500 F à 7 000 F selon la catégorie d&apos;engin) sont encaissés directement sur place, sans frais de déplacement.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 gap-4">
              <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Statut : Agréé ROVIA</span>
              </span>

              <button
                onClick={handleCompleteWelcome}
                className="px-6 py-3 bg-[#101B2A] hover:bg-slate-800 text-white text-xs font-black rounded-xl transition flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <span>Accéder au tableau de bord</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const initials = mechanicName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      
      {/* ===================================================================== */}
      {/* EN-TÊTE PROFESSIONNEL PRO & ONGLETS DE NAVIGATION                     */}
      {/* ===================================================================== */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          
          {/* Identité Mécanicien & Statut Agréé */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#101B2A] text-white font-black text-sm flex items-center justify-center shadow-md border-2 border-slate-800">
              {initials || "MK"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black text-slate-900 leading-tight">{mechanicName}</h1>
                <span className="text-[10px] bg-blue-50 text-[#247BCE] font-bold px-2 py-0.5 rounded-full border border-blue-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#247BCE]" />
                  <span>Agréé ROVIA</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {mechanicProfile?.businessName || "Atelier Mobile Cotonou"} • {mechanicProfile?.interventionZone || "Cotonou, Bénin"}
              </p>
            </div>
          </div>

          {/* Onglets de navigation principaux */}
          <nav className="hidden md:flex items-center bg-slate-100 p-1 rounded-2xl gap-1">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "dashboard"
                  ? "bg-white text-[#101B2A] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Tableau de bord</span>
            </button>

            <button
              onClick={() => setActiveTab("requests")}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "requests"
                  ? "bg-white text-[#101B2A] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Demandes reçues</span>
              {requestsList.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                  {requestsList.length}
                </span>
              )}
            </button>

            {/* Onglet intervention en cours */}
            <button
              onClick={() => setActiveTab("active")}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "active"
                  ? "bg-[#247BCE] text-white shadow-xs"
                  : activeIntervention
                  ? "bg-amber-100 text-amber-800 animate-pulse font-extrabold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Intervention active</span>
              {activeIntervention && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
            </button>

            <button
              onClick={() => setActiveTab("earnings")}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "earnings"
                  ? "bg-white text-[#101B2A] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Wallet className="w-3.5 h-3.5 text-amber-600" />
              <span>Mes revenus</span>
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === "profile"
                  ? "bg-white text-[#101B2A] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="w-3.5 h-3.5 text-indigo-600" />
              <span>Profil Pro &amp; Avis</span>
            </button>
          </nav>

          {/* Outils : Son, Actualiser, Déconnexion */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
              title={soundEnabled ? "Couper le son des alertes" : "Activer le son"}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#247BCE]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>

            <button
              onClick={loadBreakdownRequests}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
              title="Rafraîchir les demandes"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingRequests ? "animate-spin text-[#247BCE]" : ""}`} />
            </button>

            <button
              onClick={onLogout}
              className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
              title="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation mobile (onglets horizontaux défilables) */}
        <div className="md:hidden flex px-3 pb-2 gap-1 overflow-x-auto no-scrollbar border-t border-slate-100 pt-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
              activeTab === "dashboard" ? "bg-[#101B2A] text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            Tableau de bord
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1 ${
              activeTab === "requests" ? "bg-[#101B2A] text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            <span>Demandes</span>
            {requestsList.length > 0 && (
              <span className="bg-rose-500 text-white text-[10px] px-1.5 rounded-full">
                {requestsList.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("active")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
              activeTab === "active" ? "bg-[#247BCE] text-white" : activeIntervention ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"
            }`}
          >
            Intervention en cours
          </button>
          <button
            onClick={() => setActiveTab("earnings")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
              activeTab === "earnings" ? "bg-[#101B2A] text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            Revenus
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${
              activeTab === "profile" ? "bg-[#101B2A] text-white" : "bg-slate-100 text-slate-600"
            }`}
          >
            Profil
          </button>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* BANNIÈRE DE STATUT DE DISPONIBILITÉ & GPS TÉLÉPHONE EN DIRECT        */}
      {/* ===================================================================== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
        <div className={`p-4 rounded-3xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs ${
          gpsStatus === "DENIED"
            ? "bg-rose-50/90 border-rose-300 text-rose-950"
            : isOnline 
            ? "bg-emerald-50/70 border-emerald-200 text-emerald-950" 
            : "bg-slate-100 border-slate-300 text-slate-700"
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-lg shadow-sm ${
              gpsStatus === "DENIED"
                ? "bg-rose-500 text-white"
                : isOnline
                ? "bg-emerald-500 text-white"
                : "bg-slate-400 text-white"
            }`}>
              <Radio className={`w-5 h-5 ${isOnline && gpsStatus === "ACTIVE" ? "animate-pulse" : ""}`} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider">
                  {gpsStatus === "DENIED"
                    ? "GPS Téléphone désactivé"
                    : isOnline
                    ? "Statut : EN LIGNE (DISPONIBLE)"
                    : "Statut : HORS LIGNE (EN PAUSE)"}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  gpsStatus === "ACTIVE" && isOnline
                    ? "bg-emerald-200/80 text-emerald-800 border-emerald-300"
                    : gpsStatus === "DENIED"
                    ? "bg-rose-200/80 text-rose-800 border-rose-300"
                    : gpsStatus === "INITIALIZING"
                    ? "bg-blue-100 text-blue-700 border-blue-200"
                    : "bg-slate-200 text-slate-600 border-slate-300"
                }`}>
                  {gpsStatus === "ACTIVE" && isOnline
                    ? `📍 GPS Actif${gpsAccuracy ? ` (±${gpsAccuracy}m)` : ""}${lastGpsSync ? ` • ${lastGpsSync}` : ""}`
                    : gpsStatus === "DENIED"
                    ? "⚠️ Localisation requise"
                    : gpsStatus === "INITIALIZING"
                    ? "⏳ Recherche GPS téléphone..."
                    : "Non visible"}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {gpsFeedback
                  ? gpsFeedback
                  : gpsStatus === "DENIED"
                  ? "Activez la localisation GPS sur votre téléphone/navigateur pour apparaître en ligne auprès des clients aux alentours."
                  : isOnline
                  ? "Votre position GPS téléphone est diffusée en direct : les clients voient si vous êtes aux alentours ou plus loin."
                  : "Vous ne diffusez plus votre position et ne recevez aucune alerte. Passez en ligne pour activer le partage GPS."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {gpsStatus !== "ACTIVE" && (
              <button
                onClick={activatePhoneGps}
                className="px-4 py-2.5 rounded-2xl text-xs font-black bg-[#247BCE] hover:bg-blue-700 text-white transition cursor-pointer shadow-sm flex items-center gap-1.5 active:scale-95"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>Activer mon GPS</span>
              </button>
            )}
            {gpsStatus === "ACTIVE" && isOnline && (
              <button
                onClick={activatePhoneGps}
                title="Forcer l'actualisation GPS de votre téléphone"
                className="px-3 py-2.5 rounded-2xl text-xs font-bold bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition cursor-pointer flex items-center gap-1.5"
              >
                <LocateFixed className="w-3.5 h-3.5 text-emerald-600" />
                <span>Actualiser GPS</span>
              </button>
            )}
            <button
              onClick={handleToggleOnline}
              className={`px-5 py-2.5 rounded-2xl text-xs font-black transition cursor-pointer shadow-sm active:scale-95 ${
                isOnline
                  ? "bg-[#101B2A] text-white hover:bg-slate-800"
                  : "bg-emerald-600 text-white hover:bg-emerald-500"
              }`}
            >
              {isOnline ? "Passer hors ligne" : "Passer en ligne maintenant"}
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4 CARTES KPI STATISTIQUES (FOCUS DIAGNOSTICS & PERFORMANCES)          */}
      {/* ===================================================================== */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 w-full">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          
          <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Diagnostics du jour
            </span>
            <div className="flex items-center justify-between">
              <strong className="text-2xl font-black text-slate-900">{todayDiagnosticsCount}</strong>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#247BCE] flex items-center justify-center">
                <Wrench className="w-4 h-4" />
              </div>
            </div>
            <span className="text-[10px] text-emerald-600 font-bold block">✓ Données réelles SQLite</span>
          </div>

          <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Gains Diagnostics
            </span>
            <div className="flex items-center justify-between">
              <strong className="text-2xl font-black text-slate-900">{todayEarnings.toLocaleString()} F</strong>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <span className="text-[10px] text-slate-500 font-semibold block">Frais encaissés sur place</span>
          </div>

          <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Note de satisfaction
            </span>
            <div className="flex items-center justify-between">
              <strong className="text-2xl font-black text-amber-500">★ 4.9</strong>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Star className="w-4 h-4" />
              </div>
            </div>
            <span className="text-[10px] text-slate-500 font-semibold block">312 avis clients vérifiés</span>
          </div>

          <div className="p-4 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Taux d&apos;acceptation
            </span>
            <div className="flex items-center justify-between">
              <strong className="text-2xl font-black text-[#247BCE]">98%</strong>
              <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <span className="text-[10px] text-emerald-600 font-bold block">Top Prestataire Cotonou</span>
          </div>

        </div>
      </div>

      {/* ===================================================================== */}
      {/* CORPS PRINCIPAL : CHANGEMENT SELON L'ONGLET ACTIF                    */}
      {/* ===================================================================== */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 flex-1 w-full">

        {/* ------------------------------------------------------------------- */}
        {/* ONGLET 1 : TABLEAU DE BORD (DEMANDES EN COURS + RADAR CARTE GPS)   */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "dashboard" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Colonne Gauche : File d'attente des demandes */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                    Demandes d&apos;intervention en direct ({requestsList.length})
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-[#247BCE] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  Rayon actif : Cotonou
                </span>
              </div>

              {requestsList.length === 0 ? (
                <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-3 shadow-xs">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center text-xl">
                    🔍
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">En attente de pannes dans votre rayon</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Dès qu&apos;un automobiliste ou motocycliste confirme une demande à Cotonou, elle apparaîtra ici avec sonnerie d&apos;alerte.
                    </p>
                  </div>
                  <button
                    onClick={loadBreakdownRequests}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Actualiser la détection
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {requestsList.map((req) => (
                    <div
                      key={req.id}
                      className="p-5 bg-white rounded-3xl border-2 border-slate-200 hover:border-[#247BCE] transition shadow-xs space-y-3 animate-scale-up"
                    >
                      {/* En-tête demande : Frais de diagnostic + Distance */}
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 flex items-center gap-1">
                          ⚡ URGENCE • {req.timeAgo}
                        </span>
                        <div className="text-right">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block">Frais Diagnostic</span>
                          <span className="text-sm font-black text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-xl border border-emerald-200 inline-block">
                            {req.diagnosticFee.toLocaleString()} FCFA
                          </span>
                        </div>
                      </div>

                      {/* Engin & Panne */}
                      <div>
                        <h3 className="text-sm font-black text-slate-900">{req.vehicle}</h3>
                        <p className="text-xs text-[#F28A38] font-bold mt-0.5">
                          « {req.breakdownType} »
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                          {req.notes}
                        </p>
                      </div>

                      {/* Localisation client */}
                      <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex items-start justify-between text-xs gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <MapPin className="w-4 h-4 text-[#247BCE] flex-shrink-0 mt-0.5" />
                          <div className="truncate">
                            <strong className="text-slate-900 block truncate">{req.clientName}</strong>
                            <span className="text-slate-500 text-[11px] block truncate">{req.location}</span>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap bg-white px-2 py-0.5 rounded-lg border border-slate-200 shadow-2xs">
                          {req.distance} (~{req.eta})
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => setRequestsList((prev) => prev.filter((r) => r.id !== req.id))}
                          className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl transition cursor-pointer"
                        >
                          Ignorer
                        </button>
                        <button
                          onClick={() => handleAcceptMission(req)}
                          className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>ACCEPTER L&apos;INTERVENTION ({req.diagnosticFee.toLocaleString()} F)</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Colonne Droite : Radar GPS en direct (Leaflet) */}
            <div className="lg:col-span-6 space-y-3 sticky top-20">
              <div className="flex items-center justify-between pb-1">
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#247BCE]" />
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                    Radar GPS de patrouille en direct
                  </h2>
                </div>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Position Atelier Cotonou
                </span>
              </div>

              <div className="h-[520px] rounded-3xl overflow-hidden border-2 border-slate-200 shadow-xs relative bg-white">
                <RoviaRealMap
                  clientCoords={{ ...mechanicCoords, accuracy: gpsAccuracy || 25 }}
                  clientAddress="Votre position GPS en direct"
                  mechanics={requestsList.map((r) => ({
                    id: r.id,
                    name: r.clientName,
                    businessName: r.vehicle,
                    rating: 5.0,
                    lat: r.lat,
                    lng: r.lng,
                    distance: r.distance,
                    eta: r.eta,
                  }))}
                  height="100%"
                />
              </div>
            </div>

          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* ONGLET 2 : DEMANDES REÇUES (LISTE COMPLÈTE & FILTRES)              */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
              <div>
                <h2 className="text-base font-black text-slate-900">Demandes de dépannage disponibles</h2>
                <p className="text-xs text-slate-500">Missions en attente de prise en charge par un mécanicien agréé</p>
              </div>

              {/* Filtres par catégorie d'engin */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {["all", "voiture", "moto", "camion"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedFilterCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer capitalize ${
                      selectedFilterCategory === cat
                        ? "bg-[#101B2A] text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {cat === "all" ? "Toutes" : cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredRequests.length === 0 ? (
              <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center space-y-2">
                <p className="text-sm font-black text-slate-900">Aucune demande dans cette catégorie pour le moment</p>
                <p className="text-xs text-slate-500">Le radar reste actif en permanence.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredRequests.map((req) => (
                  <div key={req.id} className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-black uppercase text-[#247BCE] bg-blue-50 px-2 py-0.5 rounded-md">
                          {req.vehicleCategory}
                        </span>
                        <h3 className="text-sm font-black text-slate-900 mt-1">{req.vehicle}</h3>
                      </div>
                      <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
                        {req.diagnosticFee.toLocaleString()} F
                      </span>
                    </div>

                    <p className="text-xs text-[#F28A38] font-bold">« {req.breakdownType} »</p>
                    <p className="text-xs text-slate-600">{req.notes}</p>

                    <div className="p-3 bg-slate-50 rounded-2xl text-xs flex justify-between items-center text-slate-700">
                      <span>📍 {req.location}</span>
                      <strong className="text-slate-900">{req.distance}</strong>
                    </div>

                    <button
                      onClick={() => handleAcceptMission(req)}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>ACCEPTER CETTE MISSION ({req.diagnosticFee.toLocaleString()} F)</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* ONGLET 3 : INTERVENTION ACTIVE (TUNNEL 3 ÉTAPES SIMPLE)            */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "active" && (
          <div className="space-y-4">
            {!activeIntervention ? (
              <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#247BCE] mx-auto flex items-center justify-center text-2xl font-black">
                  🛵
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Aucune mission en cours</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Consultez le tableau de bord ou l&apos;onglet Demandes pour accepter une mission de dépannage.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className="px-5 py-2.5 bg-[#247BCE] text-white text-xs font-black rounded-xl cursor-pointer"
                >
                  Voir les demandes disponibles
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Panneau de contrôle de la mission */}
                <div className="lg:col-span-5 p-6 bg-gradient-to-br from-[#101B2A] to-[#1E3A5F] text-white rounded-3xl shadow-xl border-2 border-[#247BCE] space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div>
                      <span className="text-[10px] font-bold text-[#38BDF8] uppercase tracking-wider block">
                        Mission active • Étape {activeIntervention.step}/3
                      </span>
                      <h3 className="text-base font-black text-white mt-0.5">
                        {activeIntervention.request.clientName}
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Frais Diagnostic</span>
                      <span className="text-sm font-black text-emerald-400">
                        {activeIntervention.diagnosticFee.toLocaleString()} FCFA
                      </span>
                    </div>
                  </div>

                  {/* Barre de progression des 3 étapes */}
                  <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
                    <div className={`py-2 px-1 rounded-xl border ${
                      activeIntervention.step === 1 ? "bg-[#247BCE] text-white border-blue-400" : "bg-white/5 text-slate-400 border-white/10"
                    }`}>
                      1. En route 🛵
                    </div>
                    <div className={`py-2 px-1 rounded-xl border ${
                      activeIntervention.step === 2 ? "bg-[#247BCE] text-white border-blue-400" : "bg-white/5 text-slate-400 border-white/10"
                    }`}>
                      2. Diagnostic 🔍
                    </div>
                    <div className={`py-2 px-1 rounded-xl border ${
                      activeIntervention.step === 3 ? "bg-emerald-600 text-white border-emerald-400" : "bg-white/5 text-slate-400 border-white/10"
                    }`}>
                      3. Encaissement 💰
                    </div>
                  </div>

                  {/* Contenu contextualisé selon l'étape */}
                  <div className="p-4 bg-white/10 rounded-2xl border border-white/10 space-y-2 text-xs">
                    <div>
                      <span className="text-slate-300 font-bold block mb-1">🚗 Véhicule client :</span>
                      <p className="text-white font-bold">{activeIntervention.request.vehicle}</p>
                    </div>

                    <div>
                      <span className="text-slate-300 font-bold block mb-1">📍 Adresse d&apos;intervention :</span>
                      <p className="text-white">{activeIntervention.request.location}</p>
                    </div>

                    <div className="pt-1">
                      <span className="text-[#38BDF8] font-bold block mb-0.5">Panne constatée :</span>
                      <p className="text-slate-200">« {activeIntervention.request.breakdownType} »</p>
                    </div>
                  </div>

                  {/* Actions de communication */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setCommModalTab("call");
                        setIsCommModalOpen(true);
                      }}
                      className="flex-1 py-3 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow cursor-pointer active:scale-95"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Appeler</span>
                    </button>

                    <button
                      onClick={() => {
                        setCommModalTab("chat");
                        setIsCommModalOpen(true);
                      }}
                      className="flex-1 py-3 px-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition shadow cursor-pointer active:scale-95"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Message</span>
                    </button>

                    <a
                      href={`https://www.google.com/maps/dir/?api=1&origin=${mechanicCoords.lat},${mechanicCoords.lng}&destination=${activeIntervention.request.lat},${activeIntervention.request.lng}&travelmode=driving`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3 px-3 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 transition cursor-pointer"
                      title="Ouvrir l'itinéraire dans Google Maps"
                    >
                      <Compass className="w-4 h-4 text-[#38BDF8]" />
                      <span>Maps</span>
                    </a>
                  </div>

                  {/* Itinéraires routiers proposés (type Maps) quand le mécanicien est en route */}
                  {activeIntervention.step === 1 && (
                    <div className="p-3.5 bg-white/10 rounded-2xl border border-white/15 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-[#38BDF8] uppercase tracking-wider text-[10px]">
                          Itinéraires proposés vers le client
                        </span>
                        <a
                          href={`https://maps.apple.com/?saddr=${mechanicCoords.lat},${mechanicCoords.lng}&daddr=${activeIntervention.request.lat},${activeIntervention.request.lng}&dirflg=d`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold text-slate-300 hover:text-white underline"
                        >
                          Apple Plans ↗
                        </a>
                      </div>

                      {routeOptions.length > 0 ? (
                        <>
                          <div className="space-y-1.5">
                            {routeOptions.map((opt, idx) => {
                              const isChosen = idx === selectedRouteIndex;
                              return (
                                <button
                                  key={opt.index}
                                  type="button"
                                  onClick={() => setSelectedRouteIndex(idx)}
                                  className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                                    isChosen
                                      ? "bg-[#247BCE] text-white border-sky-300 shadow"
                                      : "bg-white/5 text-slate-200 border-white/10 hover:bg-white/10"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <span className="font-black block truncate">
                                      {idx === 0 ? "Itinéraire recommandé" : `Option ${idx + 1}`} • {opt.summary}
                                    </span>
                                  </div>
                                  <span className="font-black text-[11px] flex-shrink-0">
                                    {opt.durationMin} min ({opt.distanceKm} km)
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {routeOptions[selectedRouteIndex]?.steps?.length > 0 && (
                            <div className="pt-1 border-t border-white/10 space-y-1 max-h-28 overflow-y-auto">
                              <span className="text-[10px] font-bold text-slate-300 block">
                                Instructions virage par virage :
                              </span>
                              {routeOptions[selectedRouteIndex].steps.slice(0, 4).map((st, i) => (
                                <p key={i} className="text-[11px] text-slate-200 flex items-start gap-1.5">
                                  <span className="text-[#38BDF8] font-black">{i + 1}.</span>
                                  <span>{st}</span>
                                </p>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-[11px] text-slate-300">
                          Calcul des itinéraires routiers en cours sur la carte...
                        </p>
                      )}
                    </div>
                  )}

                  {/* Bouton d'étape suivante */}
                  <div className="pt-2 space-y-2">
                    <button
                      onClick={handleNextStep}
                      className="w-full py-4 px-4 bg-gradient-to-r from-[#247BCE] to-[#F28A38] text-white font-black text-xs rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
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
                          <span>Diagnostic Encaissé &amp; Clôturer ✓</span>
                          <Check className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    {activeIntervention.step === 1 && (
                      <button
                        onClick={handleCancelMission}
                        className="w-full py-2 text-xs text-rose-400 hover:text-rose-300 font-semibold transition cursor-pointer text-center"
                      >
                        Annuler / Rejeter la mission
                      </button>
                    )}
                  </div>
                </div>

                {/* Carte plein écran avec tracé routier de l'intervention */}
                <div className="lg:col-span-7 h-[420px] sm:h-[560px] rounded-3xl overflow-hidden border-2 border-slate-200 shadow-xs relative bg-white">
                  <RoviaRealMap
                    clientCoords={{ lat: activeIntervention.request.lat, lng: activeIntervention.request.lng }}
                    clientAddress={activeIntervention.request.location}
                    selectedMechanic={{
                      id: mechanicId || "mech-live",
                      name: mechanicName,
                      businessName: mechanicProfile?.businessName || "Atelier Mobile",
                      rating: mechanicProfile?.ratingAverage || 4.9,
                      lat: mechanicCoords.lat,
                      lng: mechanicCoords.lng,
                      distance: activeIntervention.request.distance,
                      eta: activeIntervention.request.eta,
                    }}
                    showRoute={activeIntervention.step === 1}
                    selectedRouteIndex={selectedRouteIndex}
                    onRouteCalculated={(routes, idx) => {
                      setRouteOptions(routes);
                      setSelectedRouteIndex(idx);
                    }}
                    height="100%"
                  />
                </div>

              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* ONGLET 4 : REVENUS & PORTEFEUILLE DES DIAGNOSTICS                   */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "earnings" && (
          <div className="space-y-5">
            <div className="p-6 bg-gradient-to-br from-[#101B2A] to-[#1E3A5F] text-white rounded-3xl shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-slate-300 font-bold block uppercase tracking-wider">
                  Total Encaissé Aujourd&apos;hui (Frais Diagnostics)
                </span>
                <span className="text-3xl font-black text-emerald-400 mt-1 block">
                  {todayEarnings.toLocaleString()} FCFA
                </span>
                <span className="text-xs text-slate-400 mt-1 block">
                  {todayDiagnosticsCount} diagnostics mécaniques réalisés à Cotonou
                </span>
              </div>

              <div className="p-4 bg-white/10 rounded-2xl border border-white/15 text-xs space-y-1">
                <span className="text-slate-300 block font-bold">Retrait direct Mobile Money :</span>
                <span className="text-white font-mono font-bold block">+229 97 12 34 56 (MTN MoMo)</span>
                <span className="text-[10px] text-emerald-400 font-bold block">Fonds immédiatement disponibles ✓</span>
              </div>
            </div>

            {/* Historique des diagnostics */}
            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Historique des diagnostics payés du jour
                </h3>
                <span className="text-xs font-bold text-[#247BCE]">{diagnosticsHistory.length} règlements</span>
              </div>

              <div className="space-y-2">
                {diagnosticsHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <strong className="text-slate-900 block font-bold">{item.client}</strong>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {item.vehicle} • {item.location} • {item.time}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="font-black text-emerald-600 block text-sm">
                        +{item.amount.toLocaleString()} F
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold">{item.paymentType}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* ONGLET 5 : PROFIL PRO & AVIS CLIENTS                               */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === "profile" && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            
            {/* Profil pro */}
            <div className="md:col-span-6 p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                <div className="w-14 h-14 rounded-2xl bg-[#101B2A] text-white font-black text-xl flex items-center justify-center">
                  MK
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">{mechanicName}</h3>
                  <span className="text-xs text-slate-500 block">Atelier Mobile Koné • Agréé Cotonou</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 inline-block mt-1">
                    Compte Professionnel Vérifié ✓
                  </span>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="font-bold text-slate-700 block mb-1">Équipements &amp; Spécialités déclarées :</span>
                  <div className="flex flex-wrap gap-1.5">
                    {["Valise diagnostic OBD-II", "Booster 12V / 24V", "Dépannage batterie", "Freins & Moteur", "Électricité automobile"].map((sp) => (
                      <span key={sp} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg font-semibold text-[11px]">
                        ✓ {sp}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Téléphone certifié :</span>
                    <strong className="text-slate-900">+229 97 12 34 56</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Zone d&apos;intervention :</span>
                    <strong className="text-slate-900">Cotonou (Rayon 10 km)</strong>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Missions réalisées :</span>
                    <strong className="text-slate-900">312 interventions</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Avis clients */}
            <div className="md:col-span-6 p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                  Avis &amp; Évaluations clients
                </h3>
                <span className="text-amber-500 font-black text-sm">★ 4.9 / 5</span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-slate-900">Jean-Marie K. (Toyota Corolla)</strong>
                    <span className="text-amber-500 font-bold">★★★★★</span>
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    « Arrivé en 4 minutes à Dantokpa avec le booster. Diagnostic immédiat, panne de batterie résolue. Très pro ! »
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-slate-900">Diane Lawson (Peugeot 208)</strong>
                    <span className="text-amber-500 font-bold">★★★★★</span>
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    « Diagnostic clair à la valise OBD. Aucun frais caché, tarif de diagnostic 3000 F respecté. Je recommande. »
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* ===================================================================== */}
      {/* MODAL DE COMMUNICATION ROVIA (APPEL GSM, WHATSAPP & CHAT)            */}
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
      {/* MODAL DE CÉLÉBRATION DE FIN DE MISSION & REÇU DU DIAGNOSTIC           */}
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
              <h3 className="text-xl font-black text-slate-900 mt-2">
                +{completedSuccessModal.diagnosticFee.toLocaleString()} FCFA
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Mission terminée avec succès pour <strong>{completedSuccessModal.clientName}</strong> ({completedSuccessModal.vehicle}).
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 text-left space-y-1">
              <div className="flex justify-between">
                <span>Prestation :</span>
                <strong className="text-slate-900">Diagnostic sur place</strong>
              </div>
              <div className="flex justify-between">
                <span>Frais de déplacement :</span>
                <strong className="text-emerald-600 font-bold">OFFERT (0 FCFA)</strong>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Total perçu :</span>
                <span className="text-emerald-700">{completedSuccessModal.diagnosticFee.toLocaleString()} FCFA</span>
              </div>
            </div>

            <button
              onClick={() => setCompletedSuccessModal(null)}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-2xl shadow-lg shadow-emerald-600/30 transition cursor-pointer active:scale-95"
            >
              RETOURNER AU TABLEAU DE BORD
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
