"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import RoviaCommunicationModal from "./RoviaCommunicationModal";
import { 
  AuthenticatedUser,
  createBreakdownRequest, 
  submitReview, 
  fetchClientProfile, 
  reverseGeocode, 
  updateInterventionStep,
  fetchBreakdownRequests,
  fetchNearbyMechanics,
  updateClientProfileData,
  fetchPlatformConfig
} from "@/lib/api";
import { 
  Navigation, 
  MapPin, 
  Phone, 
  MessageSquare, 
  ShieldCheck, 
  Car, 
  ChevronRight, 
  Star, 
  Clock, 
  CreditCard, 
  CheckCircle2, 
  X, 
  AlertTriangle, 
  Search, 
  ChevronDown, 
  LocateFixed, 
  Wrench, 
  Zap, 
  Shield, 
  ArrowLeft, 
  Share2, 
  FileText, 
  DollarSign, 
  Printer, 
  XCircle, 
  HelpCircle, 
  Info, 
  Bike, 
  Truck, 
  Construction, 
  Cpu, 
  Check,
  History,
  PlusCircle,
  ExternalLink,
  User,
  Mail,
  Edit3,
  Save,
  LogOut,
  Bell,
  Radio,
  Map as MapIcon,
  Eye
} from "lucide-react";

const RoviaRealMap = dynamic(() => import("@/components/RoviaRealMap"), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-slate-200 animate-pulse" />,
});

type RouteOptionSummary = {
  index: number;
  distanceKm: number;
  durationMin: number;
  summary: string;
  steps: string[];
};

interface ClientDashboardProps {
  clientName: string;
  currentUser?: AuthenticatedUser;
  onLogout: () => void;
}

// ---------------------------------------------------------------------------
// 1. GRILLE TARIFAIRE OFFICIELLE DU DIAGNOSTIC PAR CATÉGORIE D'ENGIN (ROVIA)
// ---------------------------------------------------------------------------
export const VEHICLE_CATEGORIES_CONFIG: Record<string, {
  name: string;
  shortName: string;
  icon: string;
  diagFee: number;
  desc: string;
  onQuoteOnly?: boolean;
}> = {
  moto: { name: "Moto / Tricycle", shortName: "Moto", icon: "🏍️", diagFee: 1500, desc: "2 & 3 roues, scooters, tricycles" },
  voiture: { name: "Voiture", shortName: "Voiture", icon: "🚗", diagFee: 3000, desc: "Citadines, berlines, SUV, 4x4" },
  camion: { name: "Camion", shortName: "Camion", icon: "🚛", diagFee: 5000, desc: "Poids lourds, semi-remorques" },
  tracteur: { name: "Tracteur", shortName: "Tracteur", icon: "🚜", diagFee: 5000, desc: "Tracteurs agricoles, engins agraires" },
  chantier: { name: "Engin de chantier", shortName: "Chantier", icon: "🏗️", diagFee: 7000, desc: "Pelleteuses, grues, bulldozers" },
  generateur: { name: "Groupe électrogène", shortName: "Groupe", icon: "⚡", diagFee: 2500, desc: "Groupes industriels & résidentiels" },
  industriel: { name: "Équipement industriel", shortName: "Industrie", icon: "⚙️", diagFee: 0, desc: "Compresseurs, pompes, moteurs", onQuoteOnly: true },
  autre: { name: "Autre équipement", shortName: "Autre", icon: "🔧", diagFee: 2000, desc: "Quad, bateau, matériel spécifique" },
};

// Repères géographiques officiels et précis de Cotonou
export const COTONOU_LANDMARKS = [
  { name: "Dantokpa", fullName: "Grand Marché Dantokpa, Cotonou, Bénin", lat: 6.3685, lng: 2.4332 },
  { name: "Haie Vive", fullName: "Haie Vive / Les Cocotiers, Cotonou, Bénin", lat: 6.3578, lng: 2.4034 },
  { name: "Étoile Rouge", fullName: "Place de l'Étoile Rouge, Cotonou, Bénin", lat: 6.3695, lng: 2.4080 },
  { name: "Sainte Rita", fullName: "Sainte Rita, Cotonou, Bénin", lat: 6.3712, lng: 2.3985 },
  { name: "Cadjehoun", fullName: "Cadjehoun / Aéroport, Cotonou, Bénin", lat: 6.3621, lng: 2.4112 },
  { name: "Ganhi", fullName: "Ganhi, Zone Commerciale & Port, Cotonou, Bénin", lat: 6.3582, lng: 2.4312 },
  { name: "Akpakpa", fullName: "Akpakpa PK3 / Avotrou, Cotonou, Bénin", lat: 6.3745, lng: 2.4589 },
  { name: "Fidjrossè", fullName: "Fidjrossè / Plage, Cotonou, Bénin", lat: 6.3541, lng: 2.3689 },
  { name: "Gbégamey", fullName: "Gbégamey / Camp Guézo, Cotonou, Bénin", lat: 6.3660, lng: 2.4150 },
  { name: "Aidjèdo", fullName: "Aidjèdo / Vêdoko, Cotonou, Bénin", lat: 6.3818, lng: 2.4190 },
  { name: "Ménontin", fullName: "Ménontin / Stade Mathieu Kérékou, Cotonou, Bénin", lat: 6.3850, lng: 2.3920 },
  { name: "Agla", fullName: "Agla / Les Pylônes, Cotonou, Bénin", lat: 6.3720, lng: 2.3780 },
  { name: "Saint-Michel", fullName: "Saint-Michel / Église, Cotonou, Bénin", lat: 6.3645, lng: 2.4245 },
  { name: "Godomey", fullName: "Godomey / Échangeur, Cotonou, Bénin", lat: 6.3980, lng: 2.3450 },
];

// Calcul de distance routière urbaine haversine calibrée
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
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
  const roadDistance = R * c * 1.35; // Facteur itinéraire urbain
  return Math.max(0.8, Number(roadDistance.toFixed(1)));
}

// Tarif kilométrique officiel configurable (100 FCFA / km)
const DEFAULT_TRAVEL_RATE_PER_KM = 100;

export default function ClientDashboard({ clientName, currentUser, onLogout }: ClientDashboardProps) {
  // Navigation interne du panneau latéral
  const [activeTab, setActiveTab] = useState<"request" | "history" | "garage" | "profile">("request");

  // Données du profil client utilisateur
  const [userProfile, setUserProfile] = useState({
    firstName: currentUser?.firstName || clientName || "Client",
    lastName: currentUser?.lastName || "",
    phone: currentUser?.phone || "+229 97 12 34 56",
    email: currentUser?.email || "",
    memberSince: "Novembre 2026",
    status: "Client Vérifié ✓",
    defaultAddress: currentUser?.clientProfile?.address || "Dantokpa, Cotonou, Bénin",
    emergencyContactName: "",
    emergencyContactPhone: "",
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileSaveNotification, setProfileSaveNotification] = useState<string | null>(null);

  // Cycle d'intervention
  const [stage, setStage] = useState<
    "SELECTING" | "SEARCHING" | "EN_ROUTE" | "DIAGNOSING" | "QUOTATION" | "REFUSED_DIAG_ONLY" | "COMPLETED"
  >("SELECTING");
  
  // Selected category and observation
  const [selectedCategory, setSelectedCategory] = useState<string>("voiture");
  const [clientObservation, setClientObservation] = useState<string>("Le véhicule refuse de démarrer");
  const [vehicleBrand, setVehicleBrand] = useState<string>("");
  const [vehicleColor, setVehicleColor] = useState<string>("");
  const [vehiclePlate, setVehiclePlate] = useState<string>("");
  const [vehicleError, setVehicleError] = useState<string | null>(null);
  const [pickupAddress, setPickupAddress] = useState("Dantokpa, Cotonou, Bénin");
  const [exactCoords, setExactCoords] = useState<{ lat: number; lng: number }>({ lat: 6.3685, lng: 2.4332 });
  
  // Localisation & GPS State
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationFeedback, setLocationFeedback] = useState<{ text: string; type: "info" | "success" | "error" } | null>(null);
  const [isMapExpandedMobile, setIsMapExpandedMobile] = useState<boolean>(false);
  const [isSimulatedDispatch, setIsSimulatedDispatch] = useState<boolean>(false);
  const [activeRouteSummary, setActiveRouteSummary] = useState<RouteOptionSummary | null>(null);
  
  // Pricing & Terms
  const [travelRateKm] = useState<number>(DEFAULT_TRAVEL_RATE_PER_KM);
  const [distanceKm, setDistanceKm] = useState<number>(8.0);
  const [termsAccepted, setTermsAccepted] = useState<boolean>(true);
  
  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<"mtn" | "moov" | "wave" | "cash">("mtn");
  
  // GPS & Moving mechanic simulation
  const [etaMinutes, setEtaMinutes] = useState(5);
  
  // Rating & Review
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(["Ponctuel & Rapide", "Excellente expertise"]);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null);
  const [currentInterventionId, setCurrentInterventionId] = useState<string | null>(null);
  const [isCommModalOpen, setIsCommModalOpen] = useState(false);
  const [commModalTab, setCommModalTab] = useState<"chat" | "call">("chat");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  
  // Mécanicien assigné en direct par le système de dispatch (premier à accepter)
  const [assignedMechanic, setAssignedMechanic] = useState({
    id: "mech-assigned",
    name: "Mamadou Koné",
    businessName: "Atelier Mobile Cotonou",
    rating: 4.9,
    phone: "+22997123456",
    avatar: "MK",
    lat: 6.375,
    lng: 2.440,
  });
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [liveMechanicsRaw, setLiveMechanicsRaw] = useState<any[]>([]);
  const [focusBoundsPoints, setFocusBoundsPoints] = useState<[[number, number], [number, number]] | null>(null);
  const [liveDiagnosticFees, setLiveDiagnosticFees] = useState<Record<string, number> | null>(null);

  // Historique des demandes
  const [pastInterventions, setPastInterventions] = useState<any[]>([]);

  // Quotation state proposed by mechanic
  const [mechanicQuotation, setMechanicQuotation] = useState({
    faultIdentified: "Circuit d'allumage défaillant & Alternateur hors service",
    parts: [
      { name: "Alternateur 12V certifié", price: 35000 },
      { name: "Courroie d'accessoires renforcée", price: 5000 },
    ],
    laborFee: 8000,
    workshopSupplies: 1000,
    repairTotal: 49000,
  });

  // Client vehicles from SQLite
  const [vehiclesList, setVehiclesList] = useState<any[]>([
    { brand: "Toyota", model: "Corolla", plateNumber: "CI-5491-EF", type: "Voiture", year: 2022 },
    { brand: "Peugeot", model: "3008", plateNumber: "CI-9821-AB", type: "SUV", year: 2021 },
    { brand: "Yamaha", model: "NMAX 155", plateNumber: "CI-1123-M", type: "Moto", year: 2023 },
  ]);

  // Load profile & past interventions from SQLite
  useEffect(() => {
    fetchClientProfile()
      .then((data) => {
        if (data) {
          if (data.user) {
            setUserProfile((prev) => ({
              ...prev,
              firstName: data.user.firstName || prev.firstName,
              lastName: data.user.lastName || prev.lastName,
              phone: data.user.phone || prev.phone,
              email: data.user.email || prev.email,
            }));
          }
          if (data.vehicles && data.vehicles.length > 0) {
            setVehiclesList(data.vehicles);
          }
          if (data.address) {
            setPickupAddress(data.address);
            const matched = COTONOU_LANDMARKS.find((lm) =>
              data.address.toLowerCase().includes(lm.name.toLowerCase())
            );
            if (matched) {
              setExactCoords({ lat: matched.lat, lng: matched.lng });
            }
          }
        }
      })
      .catch((e) => console.warn("Failed to load client profile:", e));

    fetchBreakdownRequests()
      .then((res) => {
        const items = Array.isArray(res) ? res : (res?.data && Array.isArray(res.data) ? res.data : []);
        if (items.length > 0) {
          setPastInterventions(items);
        }
      })
      .catch((e) => console.warn("Failed to load breakdown requests:", e));
  }, []);

  // Rafraîchissement en direct des mécaniciens ayant activé leur localisation GPS téléphone
  useEffect(() => {
    fetchPlatformConfig().then((cfg) => {
      if (cfg?.diagnosticFees) setLiveDiagnosticFees(cfg.diagnosticFees);
    });

    const loadMechanics = async () => {
      const mechs = await fetchNearbyMechanics();
      if (Array.isArray(mechs)) {
        setLiveMechanicsRaw(mechs);
      }
    };
    loadMechanics();
    const interval = setInterval(loadMechanics, 4000);
    return () => clearInterval(interval);
  }, []);

  // Liste calculée et triée des mécaniciens actifs (Aux alentours <= 5 km vs Loin > 5 km)
  const liveMechanics = liveMechanicsRaw
    .filter((m) => m.isAvailable && m.currentLatitude != null && m.currentLongitude != null)
    .map((m) => {
      const distKm = calculateDistanceKm(
        exactCoords.lat,
        exactCoords.lng,
        Number(m.currentLatitude),
        Number(m.currentLongitude)
      );
      const etaMin = Math.max(2, Math.round(distKm * 2.2));
      const fullName = m.user
        ? `${m.user.firstName || ""} ${m.user.lastName || ""}`.trim()
        : m.businessName || "Mécanicien ROVIA";
      return {
        id: m.id,
        name: fullName,
        businessName: m.businessName || "Atelier Mobile ROVIA",
        rating: m.ratingAverage || 4.9,
        lat: Number(m.currentLatitude),
        lng: Number(m.currentLongitude),
        distKm,
        distance: distKm < 1 ? `${Math.round(distKm * 1000)} m` : `${distKm} km`,
        eta: `${etaMin} min`,
        isNearby: distKm <= 5,
        phone: m.user?.phone || "+22997123456",
      };
    })
    .sort((a, b) => a.distKm - b.distKm);

  const nearbyMechanicsCount = liveMechanics.filter((m) => m.isNearby).length;
  const farMechanicsCount = liveMechanics.filter((m) => !m.isNearby).length;

  // Fermer la liste déroulante de recherche lors d'un clic en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sélection de catégorie d'engin
  const handleSelectCategory = (catKey: string) => {
    setSelectedCategory(catKey);
  };

  // -------------------------------------------------------------------------
  // FORMULES DE CALCUL TARIFAIRE SELON LE CAHIER DES CHARGES
  // -------------------------------------------------------------------------
  // Frais de déplacement supprimés : Le déplacement est gratuit / offert !
  const travelFee = 0;
  
  // Frais de diagnostic selon catégorie d'engin (synchronisés avec la grille Admin SQLite)
  const currentCategoryConfig = VEHICLE_CATEGORIES_CONFIG[selectedCategory] || VEHICLE_CATEGORIES_CONFIG.voiture;
  const diagnosticFee =
    !currentCategoryConfig.onQuoteOnly && liveDiagnosticFees && liveDiagnosticFees[selectedCategory] !== undefined
      ? liveDiagnosticFees[selectedCategory]
      : currentCategoryConfig.diagFee;

  // Libellé complet du véhicule construit à partir des détails saisis par le client
  const vehicle = [
    vehicleBrand.trim() || currentCategoryConfig.shortName,
    vehicleColor.trim() ? `Couleur ${vehicleColor.trim()}` : "",
    vehiclePlate.trim() ? `(${vehiclePlate.trim().toUpperCase()})` : "",
  ]
    .filter(Boolean)
    .join(" • ");
  
  // Total initial = Frais de diagnostic uniquement (ne comprend pas la réparation)
  const initialTotalFee = diagnosticFee;

  // Montant global en cas d'acceptation de la réparation (Diagnostic + Réparation)
  const fullInterventionTotal = initialTotalFee + mechanicQuotation.repairTotal;

  // Montant final payé selon le scénario (devis accepté vs devis refusé)
  const [isQuotationAccepted, setIsQuotationAccepted] = useState<boolean>(true);
  const totalAmountToPay = isQuotationAccepted ? fullInterventionTotal : initialTotalFee;

  // Mise à jour de localisation fluide & calcul distance
  const handleUpdateLocation = async (lat: number, lng: number, accuracy: number = 15, addressHint?: string) => {
    setExactCoords({ lat, lng });
    
    // Calcul de la distance réelle jusqu'à Mamadou Koné (Atelier Cotonou à 6.375, 2.440)
    const d = calculateDistanceKm(lat, lng, 6.375, 2.440);
    setDistanceKm(d);

    if (addressHint) {
      setPickupAddress(addressHint);
      return;
    }

    try {
      const geo = await reverseGeocode(lat, lng);
      if (geo && geo.formattedAddress) {
        setPickupAddress(geo.formattedAddress);
        return;
      }
    } catch (e) {
      console.warn("Reverse geocode error:", e);
    }
    const lngStr = lng >= 0 ? `${lng.toFixed(4)}°E` : `${Math.abs(lng).toFixed(4)}°W`;
    setPickupAddress(`Cotonou, Bénin (${lat.toFixed(4)}°N, ${lngStr})`);
  };

  // Geolocation trigger stabilisé et compatible iPhone Safari / Android Chrome
  const handleGetLocation = () => {
    if (typeof window === "undefined") return;

    if (!window.isSecureContext && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
      setLocationFeedback({
        type: "error",
        text: "Sur iPhone et Android, le GPS exige HTTPS. Ouvrez le lien sécurisé HTTPS ou choisissez votre quartier dans la liste.",
      });
      return;
    }

    if (!("geolocation" in navigator)) {
      setLocationFeedback({
        type: "error",
        text: "La géolocalisation n'est pas disponible sur cet appareil. Sélectionnez un repère Cotonou ci-dessous.",
      });
      return;
    }

    setIsLocating(true);
    setLocationFeedback({
      type: "info",
      text: "Recherche de votre position GPS...",
    });

    const applyGpsSuccess = (pos: GeolocationPosition) => {
      setIsLocating(false);
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const accuracy = Math.round(pos.coords.accuracy || 15);
      const isBenin = lat >= 6.1 && lat <= 12.5 && lng >= 0.7 && lng <= 3.9;
      if (isBenin) {
        handleUpdateLocation(lat, lng, accuracy);
        setLocationFeedback({
          type: "success",
          text: `Position GPS détectée (±${accuracy} m).`,
        });
      } else {
        handleUpdateLocation(lat, lng, accuracy);
        setLocationFeedback({
          type: "info",
          text: `Position détectée (${lat.toFixed(4)}, ${lng.toFixed(4)}). Vous pouvez ajuster sur un quartier de Cotonou si besoin.`,
        });
      }
    };

    const handleGpsFailure = (err: GeolocationPositionError) => {
      setIsLocating(false);
      if (err.code === 1) {
        setLocationFeedback({
          type: "error",
          text: "Autorisation GPS refusée. Sur iPhone : Réglages > Confidentialité > Service de localisation > Safari (Lorsqu'active). Sinon choisissez votre quartier.",
        });
      } else {
        setLocationFeedback({
          type: "error",
          text: "Signal GPS faible en intérieur. Vous pouvez toucher la carte ou choisir un quartier Cotonou ci-dessous.",
        });
      }
    };

    navigator.geolocation.getCurrentPosition(
      applyGpsSuccess,
      (err) => {
        if (err.code === 2 || err.code === 3) {
          // Deuxième tentative moins stricte pour iPhone Safari / intérieur
          navigator.geolocation.getCurrentPosition(
            applyGpsSuccess,
            handleGpsFailure,
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
          );
        } else {
          handleGpsFailure(err);
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 }
    );
  };

  // Simulation uniquement si le bouton de démo rapide a été cliqué
  useEffect(() => {
    if (stage === "EN_ROUTE" && isSimulatedDispatch) {
      const timer = setInterval(() => {
        setDistanceKm((prev) => {
          if (prev <= 0.4) {
            clearInterval(timer);
            setStage("DIAGNOSING");
            return 0.2;
          }
          return Math.max(0.2, Number((prev - 1.2).toFixed(1)));
        });
        setEtaMinutes((prev) => Math.max(1, prev - 1));
      }, 2500);

      return () => clearInterval(timer);
    }
  }, [stage, isSimulatedDispatch]);

  // Launch Breakdown Request (Enregistrement en base SQLite & Diffusion aux mécaniciens)
  const handleLaunchRequest = async () => {
    if (!vehicleBrand.trim()) {
      setVehicleError("Veuillez renseigner la marque du véhicule (ex: Toyota, Yamaha...).");
      return;
    }
    setVehicleError(null);

    if (!termsAccepted) {
      alert("Veuillez accepter les conditions tarifaires (frais de diagnostic sur place) avant de confirmer.");
      return;
    }

    setIsSimulatedDispatch(false);
    setStage("SEARCHING");
    setDispatchNotice("Diffusion de votre appel à tous les dépanneurs disponibles dans votre secteur...");

    try {
      const res = await createBreakdownRequest({
        breakdownType: `Dépannage ${currentCategoryConfig.name}`,
        description: `Constat client : ${clientObservation} | Véhicule : ${vehicle} | Frais de diagnostic : ${diagnosticFee} FCFA (Déplacement offert)`,
        latitude: exactCoords.lat,
        longitude: exactCoords.lng,
        addressText: pickupAddress,
        vehicleName: vehicle,
      });

      if (res?.success && res?.data?.id) {
        setCurrentRequestId(res.data.id);
      }
    } catch (e) {
      console.warn("DB request error:", e);
    }
  };

  // Synchronisation en direct avec la base SQLite : suivi temps réel du mécanicien assigné
  useEffect(() => {
    if (stage !== "SEARCHING" && stage !== "EN_ROUTE" && stage !== "DIAGNOSING") return;
    if (!currentRequestId || isSimulatedDispatch) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetchBreakdownRequests();
        const items = Array.isArray(res) ? res : (res?.data && Array.isArray(res.data) ? res.data : []);
        if (items.length > 0) {
          const req = items.find((r: any) => r.id === currentRequestId);
          if (req) {
            if (req.status === "ACCEPTED" && req.intervention) {
              const mech = req.intervention.mechanic;
              const mechUser = mech?.user;
              const fullName = mechUser
                ? `${mechUser.firstName} ${mechUser.lastName}`.trim()
                : mech?.businessName || "Mamadou Koné";
              const liveLat = Number(
                mech?.currentLatitude ?? req.intervention.mechanicLat ?? exactCoords.lat + 0.007
              );
              const liveLng = Number(
                mech?.currentLongitude ?? req.intervention.mechanicLng ?? exactCoords.lng + 0.005
              );

              setAssignedMechanic({
                id: mech?.id || req.intervention.mechanicId || "mech-assigned",
                name: fullName,
                businessName: mech?.businessName || "Atelier Mobile Agréé",
                rating: mech?.ratingAverage || 4.9,
                phone: mechUser?.phone || "+22997123456",
                avatar: fullName.slice(0, 2).toUpperCase(),
                lat: liveLat,
                lng: liveLng,
              });

              const liveDist = calculateDistanceKm(exactCoords.lat, exactCoords.lng, liveLat, liveLng);
              setDistanceKm(liveDist);
              setEtaMinutes(Math.max(1, Math.round(liveDist * 2.2)));
              setCurrentInterventionId(req.intervention.id);

              const intStatus = req.intervention.status;
              if (intStatus === "FINISHED") {
                setStage("COMPLETED");
              } else if (intStatus === "ARRIVED" || intStatus === "DIAGNOSING" || intStatus === "REPAIRING") {
                if (stage === "SEARCHING" || stage === "EN_ROUTE") {
                  setStage("DIAGNOSING");
                  setDispatchNotice(`${fullName} est arrivé sur place et démarre le diagnostic.`);
                }
              } else if (stage === "SEARCHING") {
                setStage("EN_ROUTE");
                setDispatchNotice(`Demande acceptée par ${fullName} ! Suivez son trajet en direct sur la carte.`);
              }
            } else if (req.status === "COMPLETED") {
              setStage("COMPLETED");
            } else if (req.status === "SEARCHING" && stage === "EN_ROUTE") {
              setStage("SEARCHING");
              setCurrentInterventionId(null);
              setDispatchNotice("⚠️ Le dépanneur précédent s'est désisté. Re-diffusion automatique aux autres dépanneurs disponibles...");
            }
          }
        }
      } catch (err) {
        console.warn("Dispatch poll error:", err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [stage, currentRequestId, exactCoords, isSimulatedDispatch]);

  // Raccourci de test : simuler l'acceptation immédiate par Mamadou Koné
  const handleSimulateAcceptance = async () => {
    setIsSimulatedDispatch(true);
    if (currentRequestId) {
      try {
        const res = await fetch(`${window.location.origin}/api/interventions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId: currentRequestId }),
        });
        const data = await res.json();
        if (data?.data?.id) {
          setCurrentInterventionId(data.data.id);
        }
      } catch (e) {
        console.warn("Simulation accept error:", e);
      }
    }
    setStage("EN_ROUTE");
    setEtaMinutes(5);
  };

  // Accepter le devis de réparation
  const handleAcceptQuotation = async () => {
    setIsQuotationAccepted(true);
    setStage("COMPLETED");

    if (currentInterventionId) {
      try {
        await updateInterventionStep({
          interventionId: currentInterventionId,
          step: 5,
          quoteAmount: fullInterventionTotal,
          completePayment: true,
        });
      } catch (e) {
        console.warn("Quotation accept error:", e);
      }
    }
  };

  // Refuser le devis de réparation (Règle 7: Seuls les frais initiaux restent dus)
  const handleRefuseQuotation = async () => {
    setIsQuotationAccepted(false);
    setStage("REFUSED_DIAG_ONLY");

    if (currentInterventionId) {
      try {
        await updateInterventionStep({
          interventionId: currentInterventionId,
          step: 5,
          quoteAmount: initialTotalFee,
          completePayment: true,
        });
      } catch (e) {
        console.warn("Quotation refuse error:", e);
      }
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-900 font-sans select-none flex">
      
      {/* ===================================================================== */}
      {/* 1. CARTE PLEIN ÉCRAN OPENSTREETMAP INTERACTIVE EN FOND                */}
      {/* ===================================================================== */}
      <div className="absolute inset-0 z-0">
        <RoviaRealMap
          clientCoords={exactCoords}
          clientAddress={pickupAddress}
          onMapClickLocation={(coords) => handleUpdateLocation(coords.lat, coords.lng)}
          mechanics={liveMechanics}
          focusBoundsPoints={focusBoundsPoints}
          onSelectMechanic={(mech) =>
            setFocusBoundsPoints([
              [exactCoords.lat, exactCoords.lng],
              [mech.lat, mech.lng],
            ])
          }
          selectedMechanic={
            stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION"
              ? {
                  id: assignedMechanic.id || "mech-assigned",
                  name: assignedMechanic.name,
                  businessName: assignedMechanic.businessName,
                  rating: assignedMechanic.rating,
                  lat: assignedMechanic.lat,
                  lng: assignedMechanic.lng,
                  distance: `${distanceKm} km`,
                  eta: `${etaMinutes} min`,
                }
              : null
          }
          searchingRadar={stage === "SEARCHING"}
          showRoute={stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION"}
          onRouteCalculated={(routes, idx) => {
            const active = routes[idx] || routes[0];
            if (active) {
              setActiveRouteSummary(active);
              if (stage === "EN_ROUTE" && !isSimulatedDispatch) {
                setDistanceKm(active.distanceKm);
                setEtaMinutes(active.durationMin);
              }
            }
          }}
          height="100%"
        />
      </div>

      {/* Mobile Floating Top Bar when Map is expanded OR searching/en_route */}
      <div className="md:hidden fixed top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setIsMapExpandedMobile((prev) => !prev)}
          className="pointer-events-auto px-3.5 py-2 rounded-full bg-[#0F172A]/95 text-white text-xs font-black shadow-xl border border-white/20 flex items-center gap-2 cursor-pointer active:scale-95"
        >
          {stage === "SEARCHING" ? (
            <Radio className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
          ) : (
            <MapIcon className="w-3.5 h-3.5 text-sky-400" />
          )}
          <span>
            {isMapExpandedMobile
              ? "Afficher le panneau"
              : stage === "SEARCHING"
              ? "Voir carte (Recherche...)"
              : stage === "EN_ROUTE"
              ? "Suivre sur la carte"
              : "Voir la carte"}
          </span>
        </button>

        {stage === "SEARCHING" && (
          <div className="pointer-events-auto px-3 py-1.5 rounded-full bg-[#247BCE] text-white text-[11px] font-black shadow-lg flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span>Recherche...</span>
          </div>
        )}
      </div>

      {/* Floating Status Pill over Map (Top Center on Desktop) */}
      <div className="hidden lg:flex absolute top-4 left-[510px] z-20 items-center gap-2.5 bg-white/95 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-slate-200/80 text-xs font-bold text-slate-800">
        <span className={`w-2.5 h-2.5 rounded-full ${liveMechanics.length > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
        <span className="text-[#101B2A] font-black">ROVIA Radar Live</span>
        <span className="text-slate-300">•</span>
        <span className="text-[#247BCE]">
          {liveMechanics.length === 0
            ? "Aucun mécanicien avec GPS actif"
            : `${nearbyMechanicsCount} aux alentours${farMechanicsCount > 0 ? ` • ${farMechanicsCount} plus loin` : ""}`}
        </span>
        <span className="text-slate-300">•</span>
        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-black">
          Déplacement Offert
        </span>
      </div>

      {/* ===================================================================== */}
      {/* 2. LE PANNEAU UNIQUE DE CONTRÔLE (EXPÉRIENCE UBER / BOLT / YANGO)     */}
      {/* ===================================================================== */}
      <aside
        className={`absolute md:top-3 md:bottom-3 md:left-4 bottom-0 inset-x-0 md:inset-x-auto z-30 w-full md:w-[460px] lg:w-[480px] ${
          isMapExpandedMobile ? "max-h-[145px] md:max-h-[calc(100vh-1.5rem)]" : "max-h-[82vh] md:max-h-[calc(100vh-1.5rem)]"
        } bg-white/98 backdrop-blur-2xl rounded-t-[32px] md:rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden pointer-events-auto transition-all duration-300`}
      >
        
        {/* Mobile handle indicator & quick map toggle */}
        <div
          onClick={() => setIsMapExpandedMobile((prev) => !prev)}
          className="md:hidden px-5 pt-2 pb-1 flex items-center justify-between cursor-pointer select-none"
        >
          <span className="text-[10px] font-black text-[#247BCE] flex items-center gap-1">
            {stage === "SEARCHING" ? (
              <>
                <Radio className="w-3 h-3 animate-pulse" />
                <span>Recherche en cours</span>
              </>
            ) : (
              <>
                <MapIcon className="w-3 h-3" />
                <span>Carte GPS</span>
              </>
            )}
          </span>
          <div className="w-10 h-1.5 bg-slate-300 rounded-full" />
          <span className="text-[10px] font-black text-slate-500">
            {isMapExpandedMobile ? "Ouvrir ↑" : "Réduire ↓"}
          </span>
        </div>

        {/* En-tête Unifié avec Logo & Onglets de navigation */}
        <div className="px-5 pt-2.5 md:pt-3.5 pb-2.5 border-b border-slate-100 bg-white/80">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#101B2A] text-white flex items-center justify-center font-black text-xs shadow-md">
                RO
              </div>
              <div>
                <h1 className="text-sm font-black text-[#101B2A] tracking-wider leading-none">ROVIA</h1>
                <span className="text-[10px] text-slate-400 font-bold">Assistance Dépannage</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("profile")}
                className="flex items-center gap-2 px-2 py-1 hover:bg-slate-100 rounded-xl transition cursor-pointer text-right group"
                title="Voir et modifier mon profil utilisateur"
              >
                <div className="w-8 h-8 rounded-full bg-[#101B2A] group-hover:bg-[#247BCE] text-white flex items-center justify-center font-black text-xs shadow-sm transition">
                  {userProfile.firstName.slice(0, 1)}{userProfile.lastName.slice(0, 1)}
                </div>
                <div>
                  <span className="text-xs font-black text-slate-900 block leading-tight">{userProfile.firstName}</span>
                  <span className="text-[9px] text-[#247BCE] font-bold group-hover:underline">Mon profil ›</span>
                </div>
              </button>

              <button
                onClick={onLogout}
                title="Déconnexion"
                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center text-xs font-bold transition cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Résumé compact visible sur mobile quand la carte est agrandie */}
          {isMapExpandedMobile && (
            <div className="md:hidden mt-1 mb-1.5 p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
              {stage === "SEARCHING" ? (
                <div className="flex items-center gap-2 min-w-0">
                  <Radio className="w-4 h-4 text-[#247BCE] animate-pulse flex-shrink-0" />
                  <span className="font-black text-slate-900 truncate">Recherche de mécanicien en cours...</span>
                </div>
              ) : stage === "EN_ROUTE" ? (
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="min-w-0">
                    <span className="font-black text-slate-900 block truncate">{assignedMechanic.name}</span>
                    <span className="text-[11px] font-bold text-[#247BCE]">
                      En route • {distanceKm} km ({etaMinutes} min)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCommModalTab("call");
                      setIsCommModalOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500 text-white text-[11px] font-black flex items-center gap-1 flex-shrink-0 cursor-pointer"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Appeler</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-[#247BCE] flex-shrink-0" />
                  <span className="font-bold text-slate-800 truncate">{pickupAddress}</span>
                </div>
              )}
            </div>
          )}

          {/* Onglets : Dépannage en direct | Historique | Garage | Profil */}
          <div className={`${isMapExpandedMobile ? "hidden md:flex" : "flex"} p-1 bg-slate-100/90 rounded-2xl gap-1`}>
            <button
              onClick={() => setActiveTab("request")}
              className={`flex-1 py-1.5 rounded-xl text-xs font-black transition cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "request"
                  ? "bg-white text-[#101B2A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#F28A38]" />
              <span className="hidden sm:inline">Dépannage</span>
              <span className="sm:hidden">SOS</span>
            </button>

            <button
              onClick={() => setActiveTab("history")}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "history"
                  ? "bg-white text-[#101B2A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <History className="w-3.5 h-3.5 text-[#247BCE]" />
              <span>Demandes</span>
            </button>

            <button
              onClick={() => setActiveTab("garage")}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "garage"
                  ? "bg-white text-[#101B2A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Car className="w-3.5 h-3.5 text-slate-600" />
              <span>Garage</span>
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                activeTab === "profile"
                  ? "bg-white text-[#101B2A] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <User className="w-3.5 h-3.5 text-indigo-600" />
              <span>Profil</span>
            </button>
          </div>
        </div>

        {/* =================================================================== */}
        {/* ONGLET 1 : DÉPANNAGE EN DIRECT (FLUX PRINCIPAL UNIQUE)               */}
        {/* =================================================================== */}
        {activeTab === "request" && (
          <>
            {/* Barre de localisation stabilisée, Recherche & Repères Cotonou */}
            <div ref={searchContainerRef} className="px-5 py-3 bg-slate-50/90 border-b border-slate-100 space-y-2 relative">
              <div className="flex items-center gap-2.5">
                <div className="w-3 h-3 rounded-full bg-[#247BCE] flex-shrink-0 ring-4 ring-blue-100" />
                <div className="flex-1 min-w-0 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider">Lieu précis de la panne</span>
                    <span className="text-[9px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                      GPS Verrouillé ✓
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={pickupAddress}
                      onChange={(e) => {
                        setPickupAddress(e.target.value);
                        setIsSearchOpen(true);
                      }}
                      onFocus={() => setIsSearchOpen(true)}
                      className="text-xs font-bold text-slate-900 bg-transparent w-full focus:outline-none truncate"
                      placeholder="Rechercher un quartier ou repère à Cotonou..."
                    />
                    {pickupAddress && (
                      <button
                        onClick={() => {
                          setPickupAddress("");
                          setIsSearchOpen(true);
                        }}
                        className="text-slate-400 hover:text-slate-600 text-xs px-1 cursor-pointer"
                        title="Effacer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Dropdown d'autocomplétion des quartiers et repères de Cotonou */}
                  {isSearchOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-60 overflow-y-auto p-1.5 space-y-1 animate-scale-up">
                      <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between">
                        <span>Sélectionner votre position à Cotonou</span>
                        <span className="text-[#247BCE]">14 quartiers</span>
                      </div>
                      {COTONOU_LANDMARKS.filter((lm) =>
                        !pickupAddress ||
                        lm.name.toLowerCase().includes(pickupAddress.toLowerCase()) ||
                        lm.fullName.toLowerCase().includes(pickupAddress.toLowerCase())
                      ).map((lm) => (
                        <button
                          key={lm.name}
                          onClick={() => {
                            handleUpdateLocation(lm.lat, lm.lng, 15, lm.fullName);
                            setIsSearchOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 rounded-xl transition flex items-center justify-between group cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin className="w-4 h-4 text-[#247BCE] flex-shrink-0 group-hover:scale-110 transition-transform" />
                            <div className="truncate">
                              <span className="text-xs font-black text-slate-900 group-hover:text-[#247BCE] block truncate">
                                {lm.name}
                              </span>
                              <span className="text-[10px] text-slate-500 block truncate">
                                {lm.fullName}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono font-semibold flex-shrink-0 ml-2">
                            {lm.lat.toFixed(4)}°N
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={isLocating}
                  title="Activer ma localisation GPS"
                  className={`px-2.5 py-2 rounded-xl text-[11px] font-black shadow-sm border transition cursor-pointer active:scale-95 flex items-center gap-1 flex-shrink-0 ${
                    isLocating
                      ? "bg-blue-100 text-[#247BCE] border-blue-200"
                      : "bg-[#247BCE] hover:bg-blue-700 text-white border-[#247BCE]"
                  }`}
                >
                  <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? "animate-spin" : ""}`} />
                  <span>{isLocating ? "GPS..." : "Localiser"}</span>
                </button>
              </div>

              {locationFeedback && (
                <div
                  className={`px-3 py-2 rounded-xl text-[11px] font-bold border flex items-center justify-between gap-2 ${
                    locationFeedback.type === "error"
                      ? "bg-rose-50 text-rose-700 border-rose-200"
                      : locationFeedback.type === "success"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-blue-50 text-[#247BCE] border-blue-200"
                  }`}
                >
                  <span>{locationFeedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setLocationFeedback(null)}
                    className="text-current opacity-60 hover:opacity-100 cursor-pointer flex-shrink-0"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Repères Cotonou & Sélection rapide 1-clic */}
              <div className="pt-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider flex-shrink-0">
                  📍 Quartiers :
                </span>
                {COTONOU_LANDMARKS.map((lm) => {
                  const isSelected =
                    Math.abs(exactCoords.lat - lm.lat) < 0.003 && Math.abs(exactCoords.lng - lm.lng) < 0.003;
                  return (
                    <button
                      key={lm.name}
                      onClick={() => {
                        handleUpdateLocation(lm.lat, lm.lng, 15, lm.fullName);
                        setIsSearchOpen(false);
                      }}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border whitespace-nowrap transition cursor-pointer flex-shrink-0 active:scale-95 ${
                        isSelected
                          ? "bg-[#247BCE] text-white border-[#247BCE] shadow-sm"
                          : "bg-white hover:bg-blue-50 hover:text-[#247BCE] hover:border-blue-300 text-slate-700 border-slate-200/80"
                      }`}
                    >
                      {lm.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Corps déroulant du flux */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              
              {/* ÉTAPE A : SÉLECTION & RÉCAPITULATIF INITIAL */}
              {stage === "SELECTING" && (
                <div className="space-y-4">
                  {/* Radar des mécaniciens en ligne (Aux alentours vs Plus loin) */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${liveMechanics.length > 0 ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                        Mécaniciens GPS en direct ({liveMechanics.length})
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {nearbyMechanicsCount} proche{nearbyMechanicsCount > 1 ? "s" : ""} • {farMechanicsCount} loin
                      </span>
                    </div>

                    {liveMechanics.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Aucun mécanicien n&apos;a activé sa localisation GPS pour le moment.
                      </p>
                    ) : (
                      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                        {liveMechanics.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              setFocusBoundsPoints([
                                [exactCoords.lat, exactCoords.lng],
                                [m.lat, m.lng],
                              ])
                            }
                            className="flex-shrink-0 px-2.5 py-1.5 bg-white hover:bg-blue-50/60 border border-slate-200 hover:border-[#247BCE] rounded-xl text-left transition cursor-pointer shadow-2xs"
                          >
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  m.isNearby ? "bg-emerald-500" : "bg-amber-500"
                                }`}
                              />
                              <span className="text-[11px] font-black text-slate-900">
                                {m.name.split(" ")[0]}
                              </span>
                              <span
                                className={`text-[9px] font-black px-1.5 py-0.5 rounded-md ${
                                  m.isNearby
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {m.isNearby ? "Aux alentours" : "Loin"}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-slate-500 block mt-0.5">
                              {m.distance} • ~{m.eta}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Catégories d'engins */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                        1. Catégorie de votre engin
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Tarifs officiels</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {Object.entries(VEHICLE_CATEGORIES_CONFIG).map(([key, cat]) => {
                        const isSelected = selectedCategory === key;
                        return (
                          <button
                            key={key}
                            onClick={() => handleSelectCategory(key)}
                            className={`relative p-2 rounded-2xl border-2 transition text-center cursor-pointer flex flex-col items-center justify-between group ${
                              isSelected
                                ? "border-[#247BCE] bg-blue-50/90 shadow-md ring-2 ring-blue-100"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            {isSelected && (
                              <div className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#247BCE] text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5" />
                              </div>
                            )}
                            <span className="text-2xl my-0.5 transform group-hover:scale-110 transition">{cat.icon}</span>
                            <span className="text-[11px] font-bold text-slate-900 leading-tight line-clamp-1">
                              {cat.shortName}
                            </span>
                            <span className={`text-[10px] font-black mt-1 px-1.5 py-0.5 rounded-md ${
                              isSelected ? "bg-[#247BCE] text-white" : "bg-slate-100 text-slate-700"
                            }`}>
                              {cat.onQuoteOnly
                                ? "Devis"
                                : `${(liveDiagnosticFees?.[key] ?? cat.diagFee).toLocaleString()} F`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Détails du véhicule (Marque, Couleur, Immatriculation) */}
                  <div className="space-y-2 p-3.5 bg-slate-50/90 rounded-2xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                        2. Détails de votre {currentCategoryConfig.shortName.toLowerCase()}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Identification sur place</span>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-1">
                          Marque &amp; Modèle <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={vehicleBrand}
                          onChange={(e) => {
                            setVehicleBrand(e.target.value);
                            if (vehicleError) setVehicleError(null);
                          }}
                          placeholder={
                            selectedCategory === "moto"
                              ? "Ex: Yamaha NMAX, Bajaj Boxer, TVS..."
                              : selectedCategory === "camion"
                              ? "Ex: Mercedes Actros, Renault Kerax..."
                              : selectedCategory === "generateur"
                              ? "Ex: Caterpillar, Perkins, Honda..."
                              : "Ex: Toyota Corolla, Peugeot 3008..."
                          }
                          className={`w-full px-3 py-2 bg-white border rounded-xl text-xs font-semibold text-slate-800 focus:outline-none transition ${
                            vehicleError
                              ? "border-rose-400 focus:border-rose-500 ring-2 ring-rose-100"
                              : "border-slate-200 focus:border-[#247BCE]"
                          }`}
                        />
                        {vehicleError && (
                          <p className="text-[10px] font-bold text-rose-600 mt-1">{vehicleError}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">
                            Couleur
                          </label>
                          <input
                            type="text"
                            value={vehicleColor}
                            onChange={(e) => setVehicleColor(e.target.value)}
                            placeholder="Ex: Noire, Blanche..."
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#247BCE] transition"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-1">
                            N° d&apos;immatriculation
                          </label>
                          <input
                            type="text"
                            value={vehiclePlate}
                            onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                            placeholder={
                              selectedCategory === "moto" || selectedCategory === "generateur"
                                ? "Optionnel"
                                : "Ex: BJ-5491-RB"
                            }
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 uppercase placeholder:normal-case focus:outline-none focus:border-[#247BCE] transition"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Constat client */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                        3. Que constatez-vous ?
                      </span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold border border-emerald-200">
                        Pas d&apos;expertise requise
                      </span>
                    </div>

                    <input
                      type="text"
                      value={clientObservation}
                      onChange={(e) => setClientObservation(e.target.value)}
                      placeholder="Ex: Ne démarre plus, fumée blanche, bruit anormal..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#247BCE] focus:bg-white transition"
                    />

                    {/* Chips de symptômes fréquents */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[
                        "🛑 Ne démarre plus",
                        "🔋 Batterie à plat",
                        "🔊 Bruit suspect",
                        "💨 Fumée / Chauffe",
                        "🛞 Crevaison",
                        "⚠️ Freins inefficaces",
                        "⚡ Panne électrique",
                      ].map((symptom) => {
                        const cleanName = symptom.replace(/^[^\s]+\s/, "");
                        const isPicked = clientObservation.includes(cleanName);
                        return (
                          <button
                            key={symptom}
                            onClick={() => setClientObservation(cleanName)}
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer flex items-center gap-1 ${
                              isPicked
                                ? "bg-[#101B2A] text-white border-[#101B2A] shadow-sm"
                                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            {symptom}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Récapitulatif des Frais Initiaux (Cahier des charges) */}
                  <div className="p-4 bg-gradient-to-br from-blue-50/90 via-white to-slate-50 rounded-2xl border-2 border-blue-200 shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#247BCE]" />
                        <span className="text-xs font-black text-[#101B2A] uppercase tracking-wider">
                          Récapitulatif des frais initiaux
                        </span>
                      </div>
                      <span className="text-[10px] font-black text-blue-700 bg-white px-2 py-0.5 rounded-full border border-blue-200">
                        Tarif garanti
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {/* Frais de diagnostic */}
                      <div className="flex justify-between items-center text-slate-700">
                        <div>
                          <span className="font-bold text-slate-900 block">
                            Frais de diagnostic ({currentCategoryConfig.shortName})
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {currentCategoryConfig.desc}
                          </span>
                        </div>
                        <span className="font-black text-slate-900 bg-white px-2 py-1 rounded-lg border border-slate-200">
                          {currentCategoryConfig.onQuoteOnly ? "Sur devis" : `${diagnosticFee.toLocaleString()} FCFA`}
                        </span>
                      </div>

                      {/* Déplacement offert */}
                      <div className="flex justify-between items-center text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-bold">
                        <span>Frais de déplacement du mécanicien :</span>
                        <span className="font-black uppercase tracking-wider">OFFERT (0 FCFA)</span>
                      </div>

                      {/* TOTAL INITIAL */}
                      <div className="pt-2 border-t-2 border-dashed border-blue-200 flex justify-between items-center text-sm font-black text-[#101B2A]">
                        <div>
                          <span>Frais initiaux à régler :</span>
                          <span className="block text-[10px] text-slate-500 font-normal">Diagnostic sur place uniquement</span>
                        </div>
                        <span className="text-lg text-[#F28A38] font-black">
                          {initialTotalFee.toLocaleString()} FCFA
                        </span>
                      </div>
                    </div>

                    {/* Explication transparente */}
                    <div className="p-2.5 bg-blue-100/40 rounded-xl border border-blue-200/60 text-[11px] text-slate-700 leading-snug flex items-start gap-2">
                      <Info className="w-4 h-4 text-[#247BCE] flex-shrink-0 mt-0.5" />
                      <div>
                        <strong>Ce montant ne comprend pas la réparation.</strong> Le prix de réparation sera chiffré par devis détaillé après examen sur place. Aucun engagement sans votre accord explicite.
                      </div>
                    </div>

                    {/* Case à cocher d'accord obligatoire */}
                    <label className="flex items-start gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className="mt-0.5 w-4 h-4 rounded text-[#247BCE] focus:ring-0 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-700 font-bold leading-tight">
                        J&apos;accepte les conditions tarifaires (Frais de diagnostic de {initialTotalFee.toLocaleString()} FCFA dus à l&apos;arrivée du mécanicien).
                      </span>
                    </label>
                  </div>

                  {/* Mode de règlement */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider block">
                      Moyen de règlement :
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { id: "mtn", label: "MTN MoMo", badge: "🟡 MoMo" },
                        { id: "moov", label: "Moov Money", badge: "🔵 Moov" },
                        { id: "wave", label: "Wave", badge: "🔷 Wave" },
                        { id: "cash", label: "Espèces", badge: "💵 Cash" },
                      ].map((pay) => (
                        <button
                          key={pay.id}
                          onClick={() => setPaymentMethod(pay.id as any)}
                          className={`text-center py-2 px-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            paymentMethod === pay.id
                              ? "bg-[#101B2A] text-white border-[#101B2A] shadow-sm"
                              : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <span className="block text-[11px]">{pay.badge}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPE B : RECHERCHE D'UN MÉCANICIEN & DISPATCH EN DIRECT */}
              {stage === "SEARCHING" && (
                <div className="py-6 text-center space-y-4">
                  <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-blue-100 animate-ping opacity-60" />
                    <div className="relative w-16 h-16 rounded-full bg-[#247BCE] text-white flex items-center justify-center shadow-lg">
                      <Navigation className="w-8 h-8 animate-spin" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Recherche du mécanicien le plus proche...
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      Diffusion en direct à tous les dépanneurs disponibles dans votre secteur.
                    </p>
                  </div>

                  {dispatchNotice && (
                    <div className="p-3 bg-blue-50/90 rounded-2xl text-xs font-bold text-[#247BCE] border border-blue-200/80 max-w-sm mx-auto">
                      {dispatchNotice}
                    </div>
                  )}

                  {/* Lien direct pour afficher la carte avec l'icône de recherche en cours */}
                  <button
                    type="button"
                    onClick={() => setIsMapExpandedMobile(true)}
                    className="md:hidden w-full max-w-xs mx-auto py-2.5 px-4 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-black rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
                  >
                    <Radio className="w-4 h-4 text-sky-400 animate-pulse" />
                    <span>Voir la carte (recherche en cours)</span>
                    <Eye className="w-3.5 h-3.5 text-slate-300" />
                  </button>

                  <div className="p-3.5 bg-slate-50 rounded-2xl text-xs space-y-1.5 border border-slate-200 max-w-xs mx-auto text-left">
                    <div className="flex justify-between text-slate-600">
                      <span>Véhicule :</span>
                      <strong className="text-slate-900">{vehicle}</strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Diagnostic à régler :</span>
                      <strong className="text-slate-900">{initialTotalFee.toLocaleString()} FCFA</strong>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Frais de déplacement :</span>
                      <span className="uppercase">OFFERT (0 F)</span>
                    </div>
                  </div>

                  {/* Bouton de test rapide pour simuler la prise en charge sans basculer d'écran */}
                  <div className="pt-2 max-w-xs mx-auto space-y-2">
                    <button
                      onClick={handleSimulateAcceptance}
                      className="w-full py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-black text-[11px] rounded-xl border border-emerald-300 transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>⚡ Simuler acceptation par un dépanneur</span>
                    </button>

                    <button
                      onClick={() => setStage("SELECTING")}
                      className="text-xs font-bold text-slate-400 hover:text-rose-600 underline cursor-pointer block mx-auto"
                    >
                      Annuler la demande
                    </button>
                  </div>
                </div>
              )}

              {/* ÉTAPE C : MÉCANICIEN EN ROUTE */}
              {stage === "EN_ROUTE" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                        Arrivée dans {etaMinutes} min ({distanceKm} km)
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-1.5">
                        Votre dépanneur arrive
                      </h3>
                    </div>
                    <div className="w-10 h-10 rounded-2xl bg-orange-100 text-[#F28A38] flex items-center justify-center font-bold text-lg shadow-sm animate-pulse">
                      ⚡
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#101B2A] text-white flex items-center justify-center font-black text-sm shadow-md">
                        {assignedMechanic.avatar}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-black text-slate-900">{assignedMechanic.name}</h4>
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium">{assignedMechanic.businessName}</p>
                        <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500 mt-0.5">
                          ★ {assignedMechanic.rating} <span className="text-slate-400 font-normal">(Dépanneur Agréé)</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setCommModalTab("call");
                          setIsCommModalOpen(true);
                        }}
                        className="w-10 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-md transition cursor-pointer active:scale-95"
                        title="Appeler le dépanneur (GSM ou appel sécurisé)"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setCommModalTab("chat");
                          setIsCommModalOpen(true);
                        }}
                        className="w-10 h-10 rounded-xl bg-[#247BCE] hover:bg-blue-700 text-white flex items-center justify-center shadow-md transition cursor-pointer relative active:scale-95"
                        title="Envoyer un message direct au dépanneur"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-white animate-pulse" />
                      </button>
                    </div>
                  </div>

                  <div className="p-3 bg-white rounded-2xl border border-slate-200 text-xs space-y-2">
                    <div className="flex items-center justify-between font-bold text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Mécanicien assigné en route :</span>
                      </span>
                      <span className="text-[#247BCE] font-black">{distanceKm} km restants</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#247BCE] rounded-full transition-all duration-1000" style={{ width: `${Math.max(15, 100 - distanceKm * 10)}%` }} />
                    </div>
                    {activeRouteSummary && (
                      <p className="text-[11px] font-semibold text-slate-500">
                        Itinéraire : {activeRouteSummary.summary} ({activeRouteSummary.durationMin} min • {activeRouteSummary.distanceKm} km)
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsMapExpandedMobile(true)}
                      className="md:hidden w-full py-2 px-3 bg-blue-50 hover:bg-blue-100 text-[#247BCE] border border-blue-200 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MapIcon className="w-3.5 h-3.5" />
                      <span>Suivre son déplacement sur la carte</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setStage("DIAGNOSING")}
                    className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    (Simuler : Le mécanicien arrive sur les lieux et débute le diagnostic)
                  </button>
                </div>
              )}

              {/* ÉTAPE D & E : DIAGNOSTIC & DEVIS */}
              {(stage === "DIAGNOSING" || stage === "QUOTATION") && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                      <h3 className="text-base font-black text-[#101B2A]">
                        Devis de réparation proposé
                      </h3>
                    </div>
                    <span className="text-[10px] font-black text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      Accord client obligatoire
                    </span>
                  </div>

                  {/* Contact direct avec le mécanicien sur place */}
                  <div className="p-3 bg-white rounded-2xl border border-slate-200 flex items-center justify-between text-xs shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#101B2A] text-white flex items-center justify-center font-black text-xs">
                        {assignedMechanic.avatar}
                      </div>
                      <div>
                        <span className="font-black text-slate-900 block leading-tight">{assignedMechanic.name}</span>
                        <span className="text-[10px] text-emerald-600 font-bold">● Sur place avec vous</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setCommModalTab("call");
                          setIsCommModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-[11px] flex items-center gap-1 transition shadow-sm cursor-pointer"
                        title="Appeler le mécanicien"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Appel</span>
                      </button>
                      <button
                        onClick={() => {
                          setCommModalTab("chat");
                          setIsCommModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 bg-[#247BCE] hover:bg-blue-600 text-white rounded-xl font-bold text-[11px] flex items-center gap-1 transition shadow-sm cursor-pointer"
                        title="Chatter avec le mécanicien"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Chat</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 bg-amber-50/90 rounded-2xl border border-amber-200 text-xs">
                    <span className="font-bold text-amber-900 block mb-0.5">🔍 Panne identifiée après diagnostic :</span>
                    <p className="text-amber-800 font-semibold">« {mechanicQuotation.faultIdentified} »</p>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 text-xs">
                    <span className="font-black text-slate-800 uppercase tracking-wider text-[10px] block">
                      Détail des pièces &amp; main-d&apos;œuvre :
                    </span>

                    {mechanicQuotation.parts.map((p, idx) => (
                      <div key={idx} className="flex justify-between text-slate-700">
                        <span>• {p.name}</span>
                        <span className="font-bold text-slate-900">{p.price.toLocaleString()} FCFA</span>
                      </div>
                    ))}

                    <div className="flex justify-between text-slate-700">
                      <span>• Main-d&apos;œuvre qualifiée (pose &amp; essais)</span>
                      <span className="font-bold text-slate-900">{mechanicQuotation.laborFee.toLocaleString()} FCFA</span>
                    </div>

                    <div className="flex justify-between text-slate-700">
                      <span>• Petites fournitures atelier</span>
                      <span className="font-bold text-slate-900">{mechanicQuotation.workshopSupplies.toLocaleString()} FCFA</span>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                      <span>Sous-total Réparation :</span>
                      <span>{mechanicQuotation.repairTotal.toLocaleString()} FCFA</span>
                    </div>

                    <div className="pt-2 border-t-2 border-slate-200 space-y-1 text-slate-600">
                      <div className="flex justify-between text-[11px]">
                        <span>Frais de diagnostic sur place ({currentCategoryConfig.shortName}) :</span>
                        <span>{diagnosticFee.toLocaleString()} FCFA</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                        <span>Frais de déplacement :</span>
                        <span>OFFERTS (0 FCFA)</span>
                      </div>
                      <div className="pt-2 border-t border-slate-300 flex justify-between font-black text-sm text-[#101B2A]">
                        <span>Total Général Intervention :</span>
                        <span className="text-base text-[#F28A38]">{fullInterventionTotal.toLocaleString()} FCFA</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      onClick={handleAcceptQuotation}
                      className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2 active:scale-98"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Accepter le devis &amp; Démarrer ({fullInterventionTotal.toLocaleString()} FCFA)</span>
                    </button>

                    <button
                      onClick={handleRefuseQuotation}
                      className="w-full py-3 px-4 bg-slate-100 hover:bg-rose-50 text-rose-700 font-bold text-xs rounded-xl border border-slate-200 hover:border-rose-200 transition cursor-pointer flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Refuser la réparation (Régler diagnostic seul : {initialTotalFee.toLocaleString()} FCFA)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ÉTAPE F : REFUS DU DEVIS */}
              {stage === "REFUSED_DIAG_ONLY" && (
                <div className="space-y-4">
                  <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 space-y-2">
                    <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                      <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                      <span>Réparation refusée par le client</span>
                    </div>
                    <p className="text-xs text-rose-700 leading-relaxed">
                      Conformément aux conditions acceptées avant votre demande, aucune réparation n&apos;est entreprise.
                      Seuls les frais de diagnostic ({diagnosticFee.toLocaleString()} FCFA) sont dus au mécanicien pour son inspection sur place.
                    </p>
                    <div className="p-2.5 bg-white rounded-xl border border-rose-100 text-[11px] text-slate-700 font-medium">
                      📋 <strong>Compte-rendu technique remis :</strong> Panne constatée « {mechanicQuotation.faultIdentified} ». Vous pouvez solliciter un autre atelier.
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-900 block">Montant final à régler :</span>
                      <span className="text-[10px] text-slate-500">Diagnostic sur place ({currentCategoryConfig.shortName})</span>
                    </div>
                    <span className="text-base font-black text-slate-900">{initialTotalFee.toLocaleString()} FCFA</span>
                  </div>

                  <button
                    onClick={() => setStage("COMPLETED")}
                    className="w-full py-3.5 bg-[#101B2A] hover:bg-slate-800 text-white font-black text-xs rounded-xl shadow-md transition cursor-pointer"
                  >
                    Régler les frais de diagnostic ({initialTotalFee.toLocaleString()} FCFA via {paymentMethod.toUpperCase()})
                  </button>
                </div>
              )}

              {/* ÉTAPE G : FACTURE & REÇU ÉLECTRONIQUE */}
              {stage === "COMPLETED" && (
                <div className="space-y-4 text-center py-2">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      {isQuotationAccepted ? "Intervention & Réparation terminées !" : "Diagnostic d'intervention clôturé !"}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Transaction enregistrée dans la base SQLite ROVIA
                    </p>
                  </div>

                  {/* REÇU ÉLECTRONIQUE */}
                  <div className="p-5 bg-white rounded-3xl border-2 border-slate-200 shadow-sm text-left space-y-3">
                    <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                      <div>
                        <h4 className="font-black text-xs text-[#101B2A] tracking-wider uppercase">ROVIA ASSISTANCE AUTOMOBILE</h4>
                        <p className="text-[10px] text-slate-400">Reçu N° ROV-REC-{Date.now().toString().slice(-6)}</p>
                      </div>
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        ACQUITTÉ ✓
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>Client :</span>
                        <span className="font-bold text-slate-900">{clientName}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Mécanicien :</span>
                        <span className="font-bold text-slate-900">Mamadou Koné (Agréé)</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Véhicule :</span>
                        <span className="font-bold text-slate-900">{vehicle}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Lieu :</span>
                        <span className="font-bold text-slate-900 truncate max-w-[200px]">{pickupAddress}</span>
                      </div>

                      <div className="pt-2 border-t border-slate-100 space-y-1">
                        <div className="flex justify-between text-slate-600">
                          <span>• Frais de déplacement du mécanicien :</span>
                          <span className="text-emerald-700 font-bold">OFFERT (0 FCFA)</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>• Frais de diagnostic sur place ({currentCategoryConfig.shortName}) :</span>
                          <span>{diagnosticFee.toLocaleString()} FCFA</span>
                        </div>
                        {isQuotationAccepted ? (
                          <div className="flex justify-between text-slate-600">
                            <span>• Réparation (Pièces + Main-d&apos;œuvre) :</span>
                            <span>{mechanicQuotation.repairTotal.toLocaleString()} FCFA</span>
                          </div>
                        ) : (
                          <div className="flex justify-between text-rose-600 text-[11px] italic">
                            <span>• Réparation :</span>
                            <span>0 FCFA (Devis refusé par le client)</span>
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-300 flex justify-between font-black text-sm text-[#101B2A]">
                        <span>Total Réglé TTC :</span>
                        <span className="text-base text-emerald-700">{totalAmountToPay.toLocaleString()} FCFA</span>
                      </div>

                      <div className="pt-1 flex justify-between text-[10px] text-slate-400">
                        <span>Mode : {paymentMethod.toUpperCase()} Mobile Money</span>
                        <span>Commission ROVIA (15%) incluse</span>
                      </div>
                    </div>

                    <button
                      onClick={() => window.print()}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Imprimer / Télécharger le reçu</span>
                    </button>
                  </div>

                  {/* Évaluation */}
                  {!reviewSubmitted ? (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                      <p className="text-xs font-bold text-slate-800 mb-2">
                        Comment s&apos;est passée l&apos;intervention ?
                      </p>
                      
                      <div className="flex justify-center gap-1.5 mb-3">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            onClick={() => setRating(s)}
                            className={`text-2xl transition cursor-pointer ${
                              s <= rating ? "text-amber-500 scale-110" : "text-slate-300"
                            }`}
                          >
                            ★
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={async () => {
                          setReviewSubmitted(true);
                          try {
                            await submitReview({
                              rating,
                              comment: `Avis client ${rating}/5 : ${selectedTags.join(", ")}`,
                              interventionId: currentRequestId || undefined,
                            });
                          } catch (e) {
                            console.warn("Review error:", e);
                          }
                        }}
                        className="w-full py-2.5 bg-[#F28A38] hover:bg-[#E07A2A] text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer"
                      >
                        Envoyer mon évaluation
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold">
                      ✓ Merci pour votre avis !
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setStage("SELECTING");
                      setReviewSubmitted(false);
                    }}
                    className="w-full py-3 bg-[#101B2A] hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    Nouvelle demande de dépannage
                  </button>
                </div>
              )}

            </div>

            {/* STICKY ACTION BAR : TOUJOURS VISIBLE ET CLAIR */}
            {stage === "SELECTING" && (
              <div className="p-4 bg-white/95 backdrop-blur-md border-t border-slate-200/90 flex items-center justify-between gap-3 shadow-lg">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider block">Total initial</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-base font-black text-[#101B2A]">{initialTotalFee.toLocaleString()}</span>
                    <span className="text-[10px] font-bold text-slate-500">FCFA</span>
                  </div>
                </div>

                <button
                  onClick={handleLaunchRequest}
                  disabled={!termsAccepted}
                  className={`flex-1 py-3.5 px-4 font-black text-xs sm:text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    termsAccepted
                      ? "bg-[#F28A38] hover:bg-[#E07A2A] active:scale-98 text-white shadow-orange-500/20"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  <span>CONFIRMER LA DEMANDE</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}

        {/* =================================================================== */}
        {/* ONGLET 2 : HISTORIQUE DES INTERVENTIONS & REÇUS                      */}
        {/* =================================================================== */}
        {activeTab === "history" && (
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-black text-[#101B2A]">Historique de vos interventions</h3>
              <span className="text-[11px] font-bold text-[#247BCE]">{pastInterventions.length} enregistrées</span>
            </div>

            {pastInterventions.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">Aucune intervention enregistrée</p>
                <p className="text-[11px] text-slate-400">Vos factures et reçus apparaîtront ici.</p>
              </div>
            ) : (
              pastInterventions.map((item, idx) => (
                <div key={item.id || idx} className="p-3.5 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 transition space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">{item.breakdownType || "Dépannage"}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {item.status || "Terminé"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{item.description || item.addressText}</p>
                  <div className="flex justify-between items-center pt-2 border-t border-slate-200/60 text-xs">
                    <span className="text-slate-400 text-[10px]">
                      {new Date(item.createdAt || Date.now()).toLocaleDateString("fr-FR")}
                    </span>
                    <button
                      onClick={() => window.print()}
                      className="text-[11px] font-bold text-[#247BCE] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Reçu</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* ONGLET 3 : MON GARAGE & GESTION DES VÉHICULES                       */}
        {/* =================================================================== */}
        {activeTab === "garage" && (
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-black text-[#101B2A]">Vos engins enregistrés</h3>
              <button
                onClick={() => {
                  const b = prompt("Marque du véhicule (ex: Toyota, Yamaha, Peugeot) :");
                  const m = prompt("Modèle (ex: Hilux, NMAX, 208) :");
                  const p = prompt("Numéro d'immatriculation (ex: CI-1234-AB) :");
                  if (b && m) {
                    setVehiclesList((prev) => [...prev, { brand: b, model: m, plateNumber: p || "", type: "Véhicule" }]);
                  }
                }}
                className="text-[11px] font-bold text-[#247BCE] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Ajouter un engin</span>
              </button>
            </div>

            <div className="space-y-2">
              {vehiclesList.map((v, idx) => (
                <div
                  key={v.plateNumber || idx}
                  className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#247BCE] flex items-center justify-center font-bold">
                      {v.type?.toLowerCase().includes("moto") ? "🏍️" : "🚗"}
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-900">{v.brand} {v.model}</h4>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {v.plateNumber || "Sans immatriculation"} • {v.type || "Véhicule"}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setVehicleBrand(`${v.brand} ${v.model}`.trim());
                      setVehicleColor(v.color || "");
                      setVehiclePlate(v.plateNumber || "");
                      setVehicleError(null);
                      if (v.type?.toLowerCase().includes("moto")) setSelectedCategory("moto");
                      else if (v.type?.toLowerCase().includes("camion")) setSelectedCategory("camion");
                      else setSelectedCategory("voiture");
                      setActiveTab("request");
                    }}
                    className="px-3 py-1 bg-slate-100 hover:bg-[#247BCE] hover:text-white rounded-xl text-[11px] font-bold text-slate-700 transition cursor-pointer"
                  >
                    Dépanner
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* ONGLET 4 : PROFIL CLIENT ÉPURÉ & SIMPLE                             */}
        {/* =================================================================== */}
        {activeTab === "profile" && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            
            {/* Carte identité client épurée */}
            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm text-center space-y-3">
              <div className="w-20 h-20 rounded-full bg-[#101B2A] text-white font-black text-2xl mx-auto flex items-center justify-center shadow-md">
                {userProfile.firstName.slice(0, 1)}{userProfile.lastName.slice(0, 1)}
              </div>

              <div>
                <h3 className="text-base font-black text-slate-900">
                  {userProfile.firstName} {userProfile.lastName}
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  {userProfile.phone}
                </p>
                <span className="inline-block mt-2 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Client Vérifié ✓
                </span>
              </div>
            </div>

            {/* Notification de mise à jour */}
            {profileSaveNotification && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold text-center animate-fade-in">
                {profileSaveNotification}
              </div>
            )}

            {/* Coordonnées & Modification simple */}
            <div className="p-5 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Mes coordonnées
                </h4>
                <button
                  onClick={() => setIsEditingProfile(!isEditingProfile)}
                  className="text-xs font-bold text-[#247BCE] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isEditingProfile ? "Annuler" : "Modifier"}</span>
                </button>
              </div>

              {isEditingProfile ? (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Prénom & Nom</label>
                    <input
                      type="text"
                      value={`${userProfile.firstName} ${userProfile.lastName}`}
                      onChange={(e) => {
                        const parts = e.target.value.split(" ");
                        setUserProfile({
                          ...userProfile,
                          firstName: parts[0] || "",
                          lastName: parts.slice(1).join(" ") || "",
                        });
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#247BCE]"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Numéro de téléphone</label>
                    <input
                      type="text"
                      value={userProfile.phone}
                      onChange={(e) => setUserProfile({ ...userProfile, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#247BCE]"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Adresse email</label>
                    <input
                      type="email"
                      value={userProfile.email}
                      onChange={(e) => setUserProfile({ ...userProfile, email: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-[#247BCE]"
                    />
                  </div>

                  <button
                    onClick={async () => {
                      await updateClientProfileData({
                        firstName: userProfile.firstName,
                        lastName: userProfile.lastName,
                        phone: userProfile.phone,
                        email: userProfile.email,
                      });
                      setIsEditingProfile(false);
                      setProfileSaveNotification("Vos coordonnées ont été enregistrées !");
                      setTimeout(() => setProfileSaveNotification(null), 3000);
                    }}
                    className="w-full py-2.5 bg-[#247BCE] hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Enregistrer</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-500">Nom :</span>
                    <strong className="text-slate-900">{userProfile.firstName} {userProfile.lastName}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-500">Téléphone :</span>
                    <strong className="text-slate-900">{userProfile.phone}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-500">Email :</span>
                    <strong className="text-slate-900">{userProfile.email}</strong>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Véhicule :</span>
                    <strong className="text-[#247BCE]">{vehicle}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Bouton de Déconnexion */}
            <button
              onClick={onLogout}
              className="w-full py-3 bg-slate-100 hover:bg-rose-50 text-rose-600 font-bold text-xs rounded-2xl border border-slate-200 hover:border-rose-200 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Se déconnecter</span>
            </button>
          </div>
        )}

      </aside>

      {/* BOUTON FLOTTANT D'ASSISTANCE & COMMUNICATION RAPIDE */}
      {(stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION" || stage === "REPAIRING") && (
        <div className="fixed bottom-6 right-6 z-40 flex items-center gap-2">
          <button
            onClick={() => {
              setCommModalTab("call");
              setIsCommModalOpen(true);
            }}
            className="w-12 h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-2xl transition cursor-pointer active:scale-95 border-2 border-white"
            title="Appeler le dépanneur"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            onClick={() => {
              setCommModalTab("chat");
              setIsCommModalOpen(true);
            }}
            className="px-4 py-3 bg-[#101B2A] hover:bg-[#1E3A5F] text-white rounded-2xl shadow-2xl transition flex items-center gap-2.5 font-black text-xs cursor-pointer active:scale-95 border-2 border-white/20"
            title="Ouvrir le chat avec le dépanneur"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <MessageSquare className="w-4 h-4 text-[#38BDF8]" />
            <span>Chat ({assignedMechanic.name.split(" ")[0]})</span>
          </button>
        </div>
      )}

      {/* MODAL DE COMMUNICATION ROVIA (CHAT DIRECT & APPEL) */}
      <RoviaCommunicationModal
        isOpen={isCommModalOpen}
        onClose={() => setIsCommModalOpen(false)}
        interventionId={currentInterventionId || "demo-int-client"}
        currentUserRole="CLIENT"
        recipientName={assignedMechanic.name}
        recipientPhone={assignedMechanic.phone}
        recipientRoleTitle={assignedMechanic.businessName || "Dépanneur Agréé ROVIA"}
        recipientAvatar={assignedMechanic.avatar}
        initialTab={commModalTab}
        vehicleInfo={vehicle}
      />

    </div>
  );
}