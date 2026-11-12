"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import RoviaClientHome from "@/components/RoviaClientHome";
import { createBreakdownRequest, submitReview, fetchClientProfile, reverseGeocode, updateInterventionStep } from "@/lib/api";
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
  Check
} from "lucide-react";

const RoviaRealMap = dynamic(() => import("@/components/RoviaRealMap"), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-slate-200 animate-pulse" />,
});

interface ClientDashboardProps {
  clientName: string;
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

// Tarif kilométrique officiel configurable (100 FCFA / km)
const DEFAULT_TRAVEL_RATE_PER_KM = 100;

export default function ClientDashboard({ clientName, onLogout }: ClientDashboardProps) {
  const [viewMode, setViewMode] = useState<"home" | "order">("home");
  const [stage, setStage] = useState<
    "SELECTING" | "SEARCHING" | "EN_ROUTE" | "DIAGNOSING" | "QUOTATION" | "REFUSED_DIAG_ONLY" | "COMPLETED"
  >("SELECTING");
  
  // Selected category and observation
  const [selectedCategory, setSelectedCategory] = useState<string>("voiture");
  const [clientObservation, setClientObservation] = useState<string>("Le véhicule refuse de démarrer");
  const [vehicle, setVehicle] = useState("Toyota Corolla 2022 (CI-5491-EF)");
  const [pickupAddress, setPickupAddress] = useState("Dantokpa, Cotonou, Bénin");
  const [exactCoords, setExactCoords] = useState<{ lat: number; lng: number }>({ lat: 6.3685, lng: 2.4332 });
  
  // Pricing & Terms
  const [travelRateKm] = useState<number>(DEFAULT_TRAVEL_RATE_PER_KM);
  const [distanceKm, setDistanceKm] = useState<number>(8.0); // 8 km exemple standard
  const [termsAccepted, setTermsAccepted] = useState<boolean>(true);
  
  // Payment Method
  const [paymentMethod, setPaymentMethod] = useState<"mtn" | "moov" | "wave" | "cash">("mtn");
  
  // GPS & Moving mechanic simulation
  const [etaMinutes, setEtaMinutes] = useState(5);
  
  // Rating & Review
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(["Ponctuel & Rapide", "Excellente expertise"]);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [currentRequestId, setCurrentRequestId] = useState<string | null>(null);
  const [currentInterventionId, setCurrentInterventionId] = useState<string | null>(null);
  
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

  // Load profile
  useEffect(() => {
    fetchClientProfile()
      .then((data) => {
        if (data?.vehicles && data.vehicles.length > 0) {
          setVehiclesList(data.vehicles);
          setVehicle(`${data.vehicles[0].brand} ${data.vehicles[0].model} (${data.vehicles[0].plateNumber || ""})`);
        }
        if (data?.address) {
          setPickupAddress(data.address);
        }
      })
      .catch((e) => console.warn("Failed to load client vehicles:", e));
  }, []);

  // Update vehicle display if category changes to Moto and a moto exists
  const handleSelectCategory = (catKey: string) => {
    setSelectedCategory(catKey);
    if (catKey === "moto") {
      const motoVehicle = vehiclesList.find((v) => v.type?.toLowerCase().includes("moto"));
      if (motoVehicle) {
        setVehicle(`${motoVehicle.brand} ${motoVehicle.model} (${motoVehicle.plateNumber || ""})`);
      } else {
        setVehicle("Moto / Scooter (Sans immatriculation requise)");
      }
    } else if (catKey === "camion") {
      setVehicle("Camion Poids Lourd");
    } else if (catKey === "voiture") {
      const carVehicle = vehiclesList.find((v) => !v.type?.toLowerCase().includes("moto"));
      if (carVehicle) {
        setVehicle(`${carVehicle.brand} ${carVehicle.model} (${carVehicle.plateNumber || ""})`);
      } else {
        setVehicle("Toyota Corolla (CI-5491-EF)");
      }
    }
  };

  // -------------------------------------------------------------------------
  // FORMULES DE CALCUL TARIFAIRE SELON LE CAHIER DES CHARGES
  // -------------------------------------------------------------------------
  // Frais de déplacement = Distance (km) × 100 FCFA
  const travelFee = Math.max(100, Math.round(distanceKm * travelRateKm));
  
  // Frais de diagnostic selon catégorie
  const currentCategoryConfig = VEHICLE_CATEGORIES_CONFIG[selectedCategory] || VEHICLE_CATEGORIES_CONFIG.voiture;
  const diagnosticFee = currentCategoryConfig.diagFee;
  
  // Total initial estimé (Déplacement + Diagnostic) - Ne comprend PAS la réparation
  const initialTotalFee = travelFee + diagnosticFee;

  // Montant global en cas d'acceptation de la réparation
  const fullInterventionTotal = initialTotalFee + mechanicQuotation.repairTotal;

  // Montant final payé selon le scénario (devis accepté vs devis refusé)
  const [isQuotationAccepted, setIsQuotationAccepted] = useState<boolean>(true);
  const totalAmountToPay = isQuotationAccepted ? fullInterventionTotal : initialTotalFee;

  // Moving mechanic simulation when EN_ROUTE
  useEffect(() => {
    if (stage === "EN_ROUTE") {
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
  }, [stage]);

  // Launch Breakdown Request (Enregistrement en base SQLite)
  const handleLaunchRequest = async () => {
    if (!termsAccepted) {
      alert("Veuillez accepter les conditions tarifaires (frais de déplacement et de diagnostic) avant de confirmer.");
      return;
    }

    setStage("SEARCHING");

    try {
      const res = await createBreakdownRequest({
        breakdownType: `Dépannage ${currentCategoryConfig.name}`,
        description: `Constat client : ${clientObservation} | Véhicule : ${vehicle} | Frais initiaux : ${initialTotalFee} FCFA (Déplacement: ${travelFee} FCFA + Diagnostic: ${diagnosticFee} FCFA)`,
        latitude: exactCoords.lat,
        longitude: exactCoords.lng,
        addressText: pickupAddress,
        vehicleName: vehicle,
      });

      if (res?.success) {
        setCurrentRequestId(res.data.id);
      }
    } catch (e) {
      console.warn("DB request error:", e);
    }

    setTimeout(() => {
      setStage("EN_ROUTE");
      setEtaMinutes(5);
    }, 2500);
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

  // Geolocation trigger
  const handleGetLocation = () => {
    if (typeof window !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setExactCoords({ lat, lng });
          try {
            const geo = await reverseGeocode(lat, lng);
            if (geo && geo.formattedAddress) {
              setPickupAddress(geo.formattedAddress);
              return;
            }
          } catch {}
          setPickupAddress(`Cotonou, Bénin (${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E)`);
        },
        () => {
          setPickupAddress("Dantokpa, Cotonou, Bénin");
          setExactCoords({ lat: 6.3685, lng: 2.4332 });
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  };

  // Vue Accueil standard
  if (viewMode === "home") {
    return (
      <RoviaClientHome
        clientName={clientName}
        onStartRequest={(vehicleCat, chosenVehicle, currentGPS) => {
          if (chosenVehicle) {
            setVehicle(`${chosenVehicle.brand} ${chosenVehicle.model} (${chosenVehicle.plateNumber || ""})`);
          }
          if (vehicleCat && VEHICLE_CATEGORIES_CONFIG[vehicleCat]) {
            handleSelectCategory(vehicleCat);
          }
          if (currentGPS) {
            setPickupAddress(currentGPS.address);
            setExactCoords({ lat: currentGPS.lat, lng: currentGPS.lng });
          }
          setViewMode("order");
        }}
        onLogout={onLogout}
      />
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-900 font-sans select-none flex">
      
      {/* ===================================================================== */}
      {/* 1. CARTE PLEIN ÉCRAN OPENSTREETMAP EN ARRIÈRE-PLAN                    */}
      {/* ===================================================================== */}
      <div className="absolute inset-0 z-0">
        <RoviaRealMap
          clientCoords={exactCoords}
          clientAddress={pickupAddress}
          mechanics={[
            {
              id: "mech-live",
              name: "Mamadou Koné",
              businessName: "Atelier Mobile Cotonou",
              rating: 4.9,
              lat: stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION"
                ? exactCoords.lat + (stage === "EN_ROUTE" ? 0.007 : 0.0004)
                : exactCoords.lat + 0.015,
              lng: stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION"
                ? exactCoords.lng + (stage === "EN_ROUTE" ? 0.005 : 0.0004)
                : exactCoords.lng + 0.014,
              distance: `${distanceKm} km`,
              eta: `${etaMinutes} min`,
            },
            {
              id: "mech-gaston",
              name: "Gaston Dossou",
              businessName: "Garage Moderne Sainte Rita",
              rating: 4.8,
              lat: exactCoords.lat - 0.011,
              lng: exactCoords.lng - 0.008,
              distance: "3.2 km",
              eta: "7 min",
            },
          ]}
          selectedMechanic={{
            id: "mech-live",
            name: "Mamadou Koné",
            businessName: "Atelier Mobile Cotonou",
            rating: 4.9,
            lat: exactCoords.lat + (stage === "EN_ROUTE" ? 0.007 : 0.0004),
            lng: exactCoords.lng + (stage === "EN_ROUTE" ? 0.005 : 0.0004),
            distance: `${distanceKm} km`,
            eta: `${etaMinutes} min`,
          }}
          showRoute={stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION"}
          height="100%"
        />
      </div>

      {/* Floating Status Pill over Map (Top Center) */}
      <div className="hidden lg:flex absolute top-4 left-[510px] z-20 items-center gap-2 bg-white/95 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-slate-200/80 text-xs font-bold text-slate-800">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
        <span>Cotonou Live Radar</span>
        <span className="text-slate-300">•</span>
        <span className="text-[#247BCE]">3 mécaniciens agréés disponibles</span>
        <span className="text-slate-300">•</span>
        <span className="text-slate-500 font-medium">Tarif officiel : 100 FCFA/km</span>
      </div>

      {/* ===================================================================== */}
      {/* 2. PANNEAU LATÉRAL MODERNE (DESKTOP: SIDEBAR / MOBILE: BOTTOM SHEET)  */}
      {/* ===================================================================== */}
      <aside className="absolute md:top-3 md:bottom-3 md:left-4 bottom-0 inset-x-0 md:inset-x-auto z-30 w-full md:w-[460px] lg:w-[480px] max-h-[88vh] md:max-h-[calc(100vh-1.5rem)] bg-white/98 backdrop-blur-2xl rounded-t-[32px] md:rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden pointer-events-auto transition-all duration-300">
        
        {/* Mobile handle indicator */}
        <div className="md:hidden w-12 h-1.5 bg-slate-300 rounded-full mx-auto my-2" />

        {/* Header du panneau */}
        <div className="px-5 pt-3.5 pb-3 border-b border-slate-100 flex items-center justify-between bg-white/60">
          <button
            onClick={() => setViewMode("home")}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 active:scale-95 text-[#101B2A] rounded-xl text-xs font-black transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Accueil ROVIA</span>
          </button>

          <div className="text-right">
            <div className="flex items-center gap-1.5 justify-end">
              <span className="text-xs font-black text-slate-900">{clientName}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <span className="text-[10px] font-bold text-[#247BCE] uppercase tracking-wider block">
              Tarification Transparente ✓
            </span>
          </div>
        </div>

        {/* Barre de localisation élégante */}
        <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full bg-[#247BCE] flex-shrink-0 ring-4 ring-blue-100" />
          <div className="flex-1 min-w-0">
            <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Lieu de la panne</span>
            <input
              type="text"
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              className="text-xs font-bold text-slate-900 bg-transparent w-full focus:outline-none truncate"
              placeholder="Position exacte du véhicule en panne..."
            />
          </div>
          <button
            onClick={handleGetLocation}
            title="Localiser par GPS haute précision"
            className="p-2 hover:bg-white rounded-xl text-[#247BCE] shadow-sm border border-slate-200/60 transition cursor-pointer active:scale-95"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        </div>

        {/* Contenu Déroulant */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          
          {/* ================================================================= */}
          {/* ÉTAPE A : SÉLECTION DE L'ENGIN & CONSTAT CLIENT                    */}
          {/* ================================================================= */}
          {stage === "SELECTING" && (
            <div className="space-y-4">
              
              {/* Titre & Sous-titre */}
              <div>
                <h2 className="text-base font-black text-[#101B2A] tracking-tight">
                  Demande d&apos;assistance mécanique
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Tarification réglementée : 100 FCFA/km + Diagnostic sur place
                </p>
              </div>

              {/* 1. Choix de la catégorie d'engin */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                    1. Catégorie de votre engin
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">Grille officielle</span>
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
                          {cat.onQuoteOnly ? "Devis" : `${cat.diagFee.toLocaleString()} F`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Véhicule client associé */}
              <div 
                onClick={() => setShowVehicleModal(true)}
                className="flex items-center justify-between p-3 bg-gradient-to-r from-slate-50 to-blue-50/40 hover:from-slate-100 hover:to-blue-100/50 rounded-2xl border border-slate-200 cursor-pointer transition shadow-sm group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white text-[#247BCE] flex items-center justify-center shadow-sm border border-slate-200">
                    <Car className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-black text-slate-900 block truncate">{vehicle}</span>
                    <span className="text-[10px] text-slate-500 font-medium">Engin rattaché au dossier</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#247BCE] group-hover:underline flex items-center gap-0.5">
                  <span>Changer</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* 2. Constat client (Sans exiger de diagnostic technique) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                    2. Que constatez-vous ?
                  </span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold border border-emerald-200">
                    Pas d&apos;expertise requise
                  </span>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={clientObservation}
                    onChange={(e) => setClientObservation(e.target.value)}
                    placeholder="Ex: Ne démarre plus, fumée blanche, bruit anormal..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#247BCE] focus:bg-white transition"
                  />
                </div>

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

              {/* 3. Récapitulatif des Frais Initiaux (Cahier des charges) */}
              <div className="p-4 bg-gradient-to-br from-blue-50/90 via-white to-slate-50 rounded-2xl border-2 border-blue-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#247BCE]" />
                    <span className="text-xs font-black text-[#101B2A] uppercase tracking-wider">
                      Récapitulatif des frais initiaux
                    </span>
                  </div>
                  <span className="text-[10px] font-black text-blue-700 bg-white px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs">
                    Tarif garanti
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  {/* Frais de déplacement */}
                  <div className="flex justify-between items-center text-slate-700">
                    <div>
                      <span className="font-bold text-slate-900 block">Frais de déplacement</span>
                      <span className="text-[10px] text-slate-500">
                        Distance routière : {distanceKm} km × 100 FCFA/km
                      </span>
                    </div>
                    <span className="font-black text-slate-900 bg-white px-2 py-1 rounded-lg border border-slate-200">
                      {travelFee.toLocaleString()} FCFA
                    </span>
                  </div>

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

                  {/* TOTAL INITIAL */}
                  <div className="pt-2 border-t-2 border-dashed border-blue-200 flex justify-between items-center text-sm font-black text-[#101B2A]">
                    <div>
                      <span>Total Initial Garanti :</span>
                      <span className="block text-[10px] text-slate-500 font-normal">Déplacement + Diagnostic sur place</span>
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
                    <strong>Ce montant ne comprend pas la réparation.</strong> Le mécanicien examinera votre engin sur place et établira un <strong>devis détaillé</strong> que vous pourrez accepter ou refuser.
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
                    J&apos;accepte les conditions tarifaires (Déplacement et diagnostic dus à l&apos;arrivée du mécanicien).
                  </span>
                </label>
              </div>

              {/* Mode de règlement */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-black text-slate-700 uppercase tracking-wider block">
                  Moyen de paiement prévu :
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

          {/* ================================================================= */}
          {/* ÉTAPE B : RECHERCHE D'UN MÉCANICIEN VALIDÉ                         */}
          {/* ================================================================= */}
          {stage === "SEARCHING" && (
            <div className="py-8 text-center space-y-4">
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
                  Localisation : {pickupAddress}
                </p>
              </div>

              <div className="p-3.5 bg-blue-50/80 rounded-2xl text-xs font-bold text-[#101B2A] border border-blue-200 max-w-xs mx-auto">
                Frais initiaux convenus : <strong>{initialTotalFee.toLocaleString()} FCFA</strong>
              </div>

              <button
                onClick={() => setStage("SELECTING")}
                className="text-xs font-bold text-slate-500 hover:text-rose-600 underline cursor-pointer"
              >
                Annuler la demande
              </button>
            </div>
          )}

          {/* ================================================================= */}
          {/* ÉTAPE C : MÉCANICIEN EN ROUTE (SUIVI GPS EN DIRECT)                 */}
          {/* ================================================================= */}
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

              {/* Fiche mécanicien */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#101B2A] text-white flex items-center justify-center font-black text-sm shadow-md">
                    MK
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-black text-slate-900">Mamadou Koné</h4>
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">Atelier Mobile Agréé Cotonou</p>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500 mt-0.5">
                      ★ 4.9 <span className="text-slate-400 font-normal">(312 dépannages)</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href="tel:+22997123456"
                    className="w-10 h-10 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-md transition"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => alert("Messagerie instantanée ROVIA connectée avec le mécanicien.")}
                    className="w-10 h-10 rounded-xl bg-[#247BCE] hover:bg-blue-700 text-white flex items-center justify-center shadow-md transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progression étapes */}
              <div className="p-3 bg-white rounded-2xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>Déplacement en cours :</span>
                  <span className="text-[#247BCE] font-black">{distanceKm} km restants</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#247BCE] rounded-full transition-all duration-1000" style={{ width: `${Math.max(15, 100 - distanceKm * 10)}%` }} />
                </div>
              </div>

              {/* Simulation arrivée */}
              <button
                onClick={() => setStage("DIAGNOSING")}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                (Simuler : Le mécanicien arrive sur les lieux et débute le diagnostic)
              </button>
            </div>
          )}

          {/* ================================================================= */}
          {/* ÉTAPE D & E : DIAGNOSTIC TERMINÉ — DEVIS DÉTAILLÉ DU MÉCANICIEN   */}
          {/* ================================================================= */}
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

              {/* Panne identifiée */}
              <div className="p-3.5 bg-amber-50/90 rounded-2xl border border-amber-200 text-xs">
                <span className="font-bold text-amber-900 block mb-0.5">🔍 Panne identifiée après diagnostic :</span>
                <p className="text-amber-800 font-semibold">« {mechanicQuotation.faultIdentified} »</p>
              </div>

              {/* Détail chiffré du devis */}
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

                {/* Récapitulatif Global Intervention */}
                <div className="pt-2 border-t-2 border-slate-200 space-y-1 text-slate-600">
                  <div className="flex justify-between text-[11px]">
                    <span>Frais de déplacement ({distanceKm} km × 100 F) :</span>
                    <span>{travelFee.toLocaleString()} FCFA</span>
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span>Frais de diagnostic ({currentCategoryConfig.shortName}) :</span>
                    <span>{diagnosticFee.toLocaleString()} FCFA</span>
                  </div>
                  <div className="pt-2 border-t border-slate-300 flex justify-between font-black text-sm text-[#101B2A]">
                    <span>Total Général Intervention :</span>
                    <span className="text-base text-[#F28A38]">{fullInterventionTotal.toLocaleString()} FCFA</span>
                  </div>
                </div>
              </div>

              {/* Choix du client (Accepter ou Refuser) */}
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
                  <span>Refuser la réparation (Payer seulement {initialTotalFee.toLocaleString()} FCFA)</span>
                </button>
              </div>

              <div className="text-center pt-1">
                <button
                  onClick={() => alert("Appel téléphonique en direct avec le mécanicien...")}
                  className="text-[11px] font-bold text-[#247BCE] hover:underline"
                >
                  📞 Échanger avec le mécanicien avant de décider
                </button>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* ÉTAPE F : SCÉNARIO REFUS DU DEVIS (RÈGLE 7)                       */}
          {/* ================================================================= */}
          {stage === "REFUSED_DIAG_ONLY" && (
            <div className="space-y-4">
              <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 space-y-2">
                <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
                  <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                  <span>Réparation refusée par le client</span>
                </div>
                <p className="text-xs text-rose-700 leading-relaxed">
                  Conformément aux conditions acceptées avant votre demande, aucune réparation n&apos;est entreprise.
                  Seuls les frais de déplacement ({travelFee.toLocaleString()} FCFA) et de diagnostic ({diagnosticFee.toLocaleString()} FCFA) sont dus.
                </p>
                <div className="p-2.5 bg-white rounded-xl border border-rose-100 text-[11px] text-slate-700 font-medium">
                  📋 <strong>Compte-rendu technique remis :</strong> Panne constatée « {mechanicQuotation.faultIdentified} ». Vous pouvez solliciter un autre atelier.
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-slate-900 block">Montant final à régler :</span>
                  <span className="text-[10px] text-slate-500">Déplacement ({travelFee} F) + Diagnostic ({diagnosticFee} F)</span>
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

          {/* ================================================================= */}
          {/* ÉTAPE G : REÇU ÉLECTRONIQUE ET CLÔTURE                             */}
          {/* ================================================================= */}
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
                      <span>• Frais de déplacement ({distanceKm} km × 100 F) :</span>
                      <span>{travelFee.toLocaleString()} FCFA</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>• Frais de diagnostic ({currentCategoryConfig.shortName}) :</span>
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
                  setViewMode("home");
                }}
                className="w-full py-3 bg-[#101B2A] hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Retour à l&apos;accueil ROVIA
              </button>
            </div>
          )}

        </div>

        {/* =================================================================== */}
        {/* FOOTER FIXE / STICKY ACTION BAR : TOUJOURS VISIBLE                  */}
        {/* =================================================================== */}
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

      </aside>

      {/* ===================================================================== */}
      {/* 3. MODAL DE CHOIX DE VÉHICULE ENREGISTRÉ                             */}
      {/* ===================================================================== */}
      {showVehicleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">Véhicule à dépanner</h3>
              <button 
                onClick={() => setShowVehicleModal(false)} 
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {vehiclesList.map((v, idx) => (
                <div
                  key={v.plateNumber || idx}
                  onClick={() => {
                    setVehicle(`${v.brand} ${v.model} (${v.plateNumber || ""})`);
                    if (v.type?.toLowerCase().includes("moto")) setSelectedCategory("moto");
                    else if (v.type?.toLowerCase().includes("camion")) setSelectedCategory("camion");
                    else setSelectedCategory("voiture");
                    setShowVehicleModal(false);
                  }}
                  className="p-3 rounded-2xl border border-slate-200 hover:border-[#247BCE] hover:bg-blue-50/50 cursor-pointer transition flex items-center justify-between group"
                >
                  <div>
                    <p className="text-xs font-black text-slate-900">{v.brand} {v.model}</p>
                    <p className="text-[10px] text-slate-500 font-medium">
                      {v.plateNumber || "Sans plaque"} • {v.type || "Véhicule"}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#247BCE] transition" />
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowVehicleModal(false)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

    </div>
  );
}