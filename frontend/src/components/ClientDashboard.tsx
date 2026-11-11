"use client";

import { useState, useEffect } from "react";
import AvyroClientHome from "@/components/AvyroClientHome";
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
  SlidersHorizontal,
  Compass
} from "lucide-react";

interface ClientDashboardProps {
  clientName: string;
  onLogout: () => void;
}

interface ServiceTariff {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  eta: string;
  priceEstimate: string;
  badge?: string;
  description: string;
}

export default function ClientDashboard({ clientName, onLogout }: ClientDashboardProps) {
  // View mode: "home" (AVYRO Home page) or "order" (Yango Full-Screen Map Dispatch)
  const [viewMode, setViewMode] = useState<"home" | "order">("home");
  
  // Navigation / State Machine (Yango flow)
  const [stage, setStage] = useState<"SELECTING" | "SEARCHING" | "EN_ROUTE" | "DIAGNOSING" | "QUOTATION" | "COMPLETED">("SELECTING");
  
  // Client selection states
  const [selectedService, setSelectedService] = useState<string>("diag");
  const [vehicle, setVehicle] = useState("Toyota Corolla 2022 (CI-5491-EF)");
  const [pickupAddress, setPickupAddress] = useState("Cocody Riviera Golf, Bd Mitterrand, Abidjan");
  const [paymentMethod, setPaymentMethod] = useState<"wave" | "orange" | "card" | "cash">("wave");
  
  // Interactive GPS coordinates & simulated markers
  const [mechanicPosition, setMechanicPosition] = useState({ x: 32, y: 72 });
  const [clientPosition, setClientPosition] = useState({ x: 55, y: 45 });
  const [etaMinutes, setEtaMinutes] = useState(4);
  const [distanceKm, setDistanceKm] = useState(1.4);
  
  // Rating state
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(["Ponctuel & Rapide", "Excellente expertise"]);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);

  // Yango-styled service tiers
  const services: ServiceTariff[] = [
    {
      id: "express",
      name: "Dépannage Express",
      subtitle: "Batterie, crevaison, fusible",
      icon: "⚡",
      eta: "3 min",
      priceEstimate: "8 000 - 12 000 FCFA",
      badge: "Le plus rapide",
      description: "Booster pro haute puissance, changement roue de secours, gonflage express sur place.",
    },
    {
      id: "diag",
      name: "Diagnostic & Mécanique",
      subtitle: "Valise OBD, moteur, démarrage",
      icon: "⚙️",
      eta: "5 min",
      priceEstimate: "15 000 - 25 000 FCFA",
      badge: "Populaire",
      description: "Diagnostic électronique valise multi-marques, recherche de panne moteur et allumage.",
    },
    {
      id: "freinage",
      name: "Freins & Liaison au sol",
      subtitle: "Plaquettes, liquide, direction",
      icon: "🛑",
      eta: "6 min",
      priceEstimate: "18 000 - 30 000 FCFA",
      description: "Intervention sécurité urgente : purge, remplacement plaquettes, rotules ou amortisseurs.",
    },
    {
      id: "towing",
      name: "Remorquage Plateau",
      subtitle: "Transport sécurisé vers garage",
      icon: "🛟",
      eta: "10 min",
      priceEstimate: "25 000 - 45 000 FCFA",
      badge: "Assistance Lourde",
      description: "Plateau treuil hydraulique pour véhicule immobilisé ou accidenté, toute distance.",
    },
  ];

  const currentServiceObj = services.find((s) => s.id === selectedService) || services[1];

  // Simulated live route progression when mechanic is en route
  useEffect(() => {
    if (stage === "EN_ROUTE") {
      const timer = setInterval(() => {
        setMechanicPosition((prev) => {
          const dx = clientPosition.x - prev.x;
          const dy = clientPosition.y - prev.y;
          if (Math.abs(dx) < 3 && Math.abs(dy) < 3) {
            clearInterval(timer);
            setStage("DIAGNOSING");
            return { x: clientPosition.x - 2, y: clientPosition.y - 2 };
          }
          return {
            x: prev.x + dx * 0.15,
            y: prev.y + dy * 0.15,
          };
        });

        setDistanceKm((prev) => Math.max(0.2, Number((prev - 0.25).toFixed(1))));
        setEtaMinutes((prev) => Math.max(1, prev - 1));
      }, 2500);

      return () => clearInterval(timer);
    }
  }, [stage, clientPosition]);

  const handleLaunchRequest = () => {
    setStage("SEARCHING");
    setTimeout(() => {
      setStage("EN_ROUTE");
      setEtaMinutes(4);
      setDistanceKm(1.4);
      setMechanicPosition({ x: 30, y: 75 });
    }, 2800);
  };

  const handleToggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  // If user is on the main AVYRO Client Home screen
  if (viewMode === "home") {
    return (
      <AvyroClientHome
        clientName={clientName}
        onStartRequest={(vehicleCat) => {
          if (vehicleCat) {
            if (vehicleCat === "moto") setVehicle("Yamaha NMAX (CI-1123-M)");
            else if (vehicleCat === "camion") setVehicle("Mercedes Actros (CI-7812-PL)");
            else if (vehicleCat === "tracteur") setVehicle("Massey Ferguson (AGRI-04)");
            else if (vehicleCat === "chantier") setVehicle("Caterpillar 320D (TP-09)");
            else setVehicle("Toyota Corolla 2022 (CI-5491-EF)");
          }
          setViewMode("order");
        }}
        onLogout={onLogout}
      />
    );
  }

  // Otherwise, display the full-screen Yango Dispatch & GPS Tracking mode
  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-100 flex flex-col font-sans select-none">
      
      {/* =========================================================================
          FULLSCREEN INTERACTIVE VECTOR MAP
          ========================================================================= */}
      <div className="absolute inset-0 z-0 yango-map-bg overflow-hidden">
        <svg className="w-full h-full object-cover" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M -50,600 Q 300,520 600,620 T 1300,560 L 1300,800 L -50,800 Z"
            fill="#E0F2FE"
            opacity="0.8"
          />
          <text x="350" y="660" fill="#0284C7" fontSize="13" fontWeight="bold" opacity="0.4" letterSpacing="3">
            LAGUNE ÉBRIÉ
          </text>

          <rect x="80" y="90" width="160" height="120" rx="20" fill="#DCFCE7" opacity="0.6" />
          <text x="110" y="155" fill="#15803D" fontSize="11" fontWeight="600" opacity="0.5">Parc National du Banco</text>

          <rect x="750" y="140" width="180" height="130" rx="24" fill="#DCFCE7" opacity="0.6" />
          <text x="780" y="205" fill="#15803D" fontSize="11" fontWeight="600" opacity="0.5">Golf Club d&apos;Abidjan</text>

          <path d="M -50,150 L 1200,650" stroke="#FFFFFF" strokeWidth="26" strokeLinecap="round" />
          <path d="M -50,150 L 1200,650" stroke="#CBD5E1" strokeWidth="16" strokeLinecap="round" />
          <path d="M -50,150 L 1200,650" stroke="#F8FAFC" strokeWidth="14" strokeLinecap="round" />

          <path d="M 600,-50 L 400,800" stroke="#FFFFFF" strokeWidth="24" strokeLinecap="round" />
          <path d="M 600,-50 L 400,800" stroke="#CBD5E1" strokeWidth="14" strokeLinecap="round" />
          <path d="M 600,-50 L 400,800" stroke="#F8FAFC" strokeWidth="12" strokeLinecap="round" />

          <path d="M 150,450 C 400,200 800,200 1050,450" fill="none" stroke="#FFFFFF" strokeWidth="20" />
          <path d="M 150,450 C 400,200 800,200 1050,450" fill="none" stroke="#E2E8F0" strokeWidth="12" />

          {(stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION") && (
            <>
              <path
                d={`M ${mechanicPosition.x * 12},${mechanicPosition.y * 8} Q ${(mechanicPosition.x + clientPosition.x) * 6},${(mechanicPosition.y + clientPosition.y) * 4} ${clientPosition.x * 12},${clientPosition.y * 8}`}
                fill="none"
                stroke="#247BCE"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.3"
              />
              <path
                d={`M ${mechanicPosition.x * 12},${mechanicPosition.y * 8} Q ${(mechanicPosition.x + clientPosition.x) * 6},${(mechanicPosition.y + clientPosition.y) * 4} ${clientPosition.x * 12},${clientPosition.y * 8}`}
                fill="none"
                stroke="#247BCE"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>

        {/* Nearby Mechanics Pins */}
        {stage === "SELECTING" && (
          <>
            <div className="absolute top-[28%] left-[42%] flex flex-col items-center cursor-pointer group animate-float">
              <div className="bg-white px-2 py-0.5 rounded-full shadow-md border border-slate-200 text-[10px] font-bold text-slate-800 flex items-center gap-1 mb-1">
                <span className="text-amber-500">★ 4.9</span>
                <span>• 3 min</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-[#101B2A] text-white flex items-center justify-center shadow-yango border-2 border-white">
                <Wrench className="w-4 h-4 text-[#F28A38]" />
              </div>
            </div>

            <div className="absolute top-[48%] left-[68%] flex flex-col items-center cursor-pointer group animate-float">
              <div className="bg-white px-2 py-0.5 rounded-full shadow-md border border-slate-200 text-[10px] font-bold text-slate-800 flex items-center gap-1 mb-1">
                <span className="text-amber-500">★ 4.8</span>
                <span>• 5 min</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-[#101B2A] text-white flex items-center justify-center shadow-yango border-2 border-white">
                <Wrench className="w-4 h-4 text-[#247BCE]" />
              </div>
            </div>
          </>
        )}

        {/* Searching Radar */}
        {stage === "SEARCHING" && (
          <div className="absolute top-[45%] left-[55%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
            <div className="w-48 h-48 rounded-full bg-[#247BCE]/15 border border-[#247BCE]/30 animate-ping" />
            <div className="absolute w-72 h-72 rounded-full bg-[#247BCE]/10 border border-[#247BCE]/20 animate-pulse" />
          </div>
        )}

        {/* Client Pin */}
        <div className="absolute top-[45%] left-[55%] -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
          <div className="relative flex items-center justify-center">
            <div className="w-6 h-6 rounded-full bg-[#247BCE]/30 animate-pulse-glow" />
            <div className="absolute w-4 h-4 rounded-full bg-[#247BCE] border-2 border-white shadow-lg" />
          </div>
          <div className="mt-1 bg-[#101B2A] text-white px-2.5 py-1 rounded-full shadow-yango text-[11px] font-bold flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>Votre véhicule</span>
          </div>
        </div>

        {/* Mechanic moving marker */}
        {(stage === "EN_ROUTE" || stage === "DIAGNOSING" || stage === "QUOTATION") && (
          <div
            className="absolute z-20 flex flex-col items-center transition-all duration-1000 ease-linear"
            style={{ top: `${mechanicPosition.y}%`, left: `${mechanicPosition.x}%` }}
          >
            <div className="bg-[#101B2A] text-white px-2.5 py-0.5 rounded-full shadow-yango text-[11px] font-black flex items-center gap-1 mb-1 border border-slate-700">
              <span className="text-[#F28A38]">Mamadou</span>
              <span className="text-slate-400 font-normal">({distanceKm} km)</span>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#247BCE] to-[#101B2A] text-white flex items-center justify-center shadow-yango-elevated border-2 border-white">
              <Navigation className="w-5 h-5 -rotate-45" />
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          FLOATING TOP HEADER WITH BACK TO HOME
          ========================================================================= */}
      <header className="relative z-30 pt-3 px-4 max-w-lg mx-auto w-full pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl p-2.5 shadow-yango border border-slate-200/80 flex items-center justify-between">
          <button
            onClick={() => setViewMode("home")}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#101B2A] rounded-xl text-xs font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Accueil AVYRO</span>
          </button>

          <div className="text-right">
            <p className="text-xs font-bold text-slate-900 leading-tight">
              {clientName}
            </p>
            <p className="text-[10px] text-[#247BCE] font-bold">Commande en cours</p>
          </div>
        </div>

        {/* Address Search Bar */}
        <div className="mt-2 bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2.5 shadow-yango border border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-3 h-3 rounded-full bg-[#247BCE] flex-shrink-0" />
            <input
              type="text"
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              className="text-xs font-semibold text-slate-800 bg-transparent w-full focus:outline-none truncate"
              placeholder="Position de votre véhicule en panne..."
            />
          </div>
          <button
            onClick={() => setPickupAddress("Cocody Riviera Golf, Bd Mitterrand, Abidjan")}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-[#247BCE] transition"
          >
            <LocateFixed className="w-4 h-4 text-[#247BCE]" />
          </button>
        </div>
      </header>

      {/* Floating Map Re-center button */}
      <div className="absolute right-4 top-36 z-20 flex flex-col gap-2">
        <button
          onClick={() => {
            setPickupAddress("Cocody Riviera Golf, Bd Mitterrand, Abidjan");
          }}
          className="w-10 h-10 rounded-full bg-white shadow-yango border border-slate-200 flex items-center justify-center text-slate-700 hover:text-[#247BCE] transition active:scale-95"
        >
          <Compass className="w-5 h-5" />
        </button>
      </div>

      {/* =========================================================================
          SIGNATURE BOTTOM SHEET DRAWER
          ========================================================================= */}
      <div className="mt-auto relative z-30 w-full max-w-lg mx-auto pointer-events-auto">
        <div className="bg-white rounded-t-[32px] shadow-yango-sheet border-t border-slate-200/80 p-5 max-h-[75vh] overflow-y-auto">
          
          <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />

          {/* STAGE 1: TARIFF SELECTION */}
          {stage === "SELECTING" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-[#101B2A] tracking-tight">
                    Choisissez votre service de dépannage
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Mécaniciens agréés &amp; certifiés à proximité
                  </p>
                </div>

                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Pros validés
                </span>
              </div>

              {/* Vehicle Pill */}
              <div 
                onClick={() => setShowVehicleModal(true)}
                className="flex items-center justify-between p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200/80 cursor-pointer transition"
              >
                <div className="flex items-center gap-2">
                  <Car className="w-4 h-4 text-[#247BCE]" />
                  <span className="text-xs font-semibold text-slate-800">{vehicle}</span>
                </div>
                <span className="text-[11px] font-bold text-[#247BCE]">Modifier</span>
              </div>

              {/* Service Cards Carousel */}
              <div className="space-y-2.5">
                {services.map((item) => {
                  const isSelected = selectedService === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedService(item.id)}
                      className={`relative p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? "border-[#247BCE] bg-blue-50/50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shadow-sm ${
                          isSelected ? "bg-[#247BCE] text-white" : "bg-slate-100 text-slate-800"
                        }`}>
                          {item.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-xs font-black text-slate-900">{item.name}</h3>
                            {item.badge && (
                              <span className="text-[9px] font-bold uppercase tracking-wider bg-[#F28A38] text-white px-1.5 py-0.5 rounded">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.subtitle}</p>
                          <p className="text-[10px] font-semibold text-[#247BCE] mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Arrivée estimée : {item.eta}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-black text-slate-900">{item.priceEstimate}</p>
                        <span className="text-[10px] text-slate-400">Devis garanti</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Payment selector */}
              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">Règlement :</span>
                <div className="flex gap-1.5">
                  {[
                    { id: "wave", label: "Wave", color: "bg-cyan-500 text-white" },
                    { id: "orange", label: "Orange Money", color: "bg-orange-500 text-white" },
                    { id: "card", label: "Carte CB", color: "bg-[#101B2A] text-white" },
                    { id: "cash", label: "Espèces", color: "bg-emerald-600 text-white" },
                  ].map((pay) => (
                    <button
                      key={pay.id}
                      onClick={() => setPaymentMethod(pay.id as any)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg transition ${
                        paymentMethod === pay.id
                          ? `${pay.color} ring-2 ring-[#101B2A]`
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {pay.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleLaunchRequest}
                className="w-full py-4 bg-[#F28A38] hover:bg-[#E07A2A] active:scale-98 text-white font-black text-sm rounded-2xl shadow-yango-elevated transition-all flex items-center justify-center gap-2"
              >
                <span>COMMANDER LE DÉPANNAGE ({currentServiceObj.name})</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STAGE 2: SEARCHING */}
          {stage === "SEARCHING" && (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-blue-50 border-2 border-blue-200 flex items-center justify-center mx-auto text-[#247BCE] animate-spin">
                <Navigation className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Recherche du mécanicien le plus proche...
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Transmission de votre panne ({currentServiceObj.name}) aux professionnels validés.
                </p>
              </div>

              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="h-full bg-[#247BCE] rounded-full animate-pulse" style={{ width: "65%" }} />
              </div>

              <button
                onClick={() => setStage("SELECTING")}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 underline pt-2"
              >
                Annuler la recherche
              </button>
            </div>
          )}

          {/* STAGE 3: EN ROUTE */}
          {stage === "EN_ROUTE" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#247BCE] bg-blue-50 px-2 py-0.5 rounded-full">
                    Arrivée dans {etaMinutes} min ({distanceKm} km)
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-1">
                    Votre mécanicien arrive
                  </h3>
                </div>
                <div className="w-10 h-10 rounded-full bg-orange-50 text-[#F28A38] flex items-center justify-center font-bold text-xs animate-bounce">
                  ⚡
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#101B2A] text-white flex items-center justify-center font-black text-sm shadow-md">
                    MK
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-bold text-slate-900">Mamadou Koné</h4>
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium">Fourgon Atelier Peugeot (CI-9041-EF)</p>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500 mt-0.5">
                      ★ 4.9 <span className="text-slate-400 font-normal">(312 interventions)</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href="tel:+2250712345678"
                    className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center shadow-md transition"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => alert("Messagerie instantanée AVYRO connectée avec Mamadou Koné.")}
                    className="w-10 h-10 rounded-full bg-[#247BCE] hover:bg-blue-700 text-white flex items-center justify-center shadow-md transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                onClick={() => setStage("DIAGNOSING")}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition"
              >
                (Simuler arrivée du mécanicien sur les lieux)
              </button>
            </div>
          )}

          {/* STAGE 4: QUOTATION */}
          {(stage === "DIAGNOSING" || stage === "QUOTATION") && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <h3 className="text-base font-black text-slate-900">
                  Mécanicien sur place • Devis obligatoire
                </h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Le mécanicien a inspecté votre véhicule. Validez le devis détaillé ci-dessous avant le début des travaux :
              </p>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Diagnostic électronique valise OBD :</span>
                  <span className="font-bold text-slate-900">5 000 FCFA</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Remplacement batterie &amp; test alternateur :</span>
                  <span className="font-bold text-slate-900">10 000 FCFA</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Fourniture batterie certifiée :</span>
                  <span className="font-bold text-slate-900">35 000 FCFA</span>
                </div>
                <div className="pt-2 border-t border-slate-300 flex justify-between font-black text-sm text-slate-900">
                  <span>Total TTC :</span>
                  <span className="text-[#F28A38] text-base">50 000 FCFA</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setStage("SELECTING")}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                >
                  Refuser le devis
                </button>
                <button
                  onClick={() => setStage("COMPLETED")}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-yango transition"
                >
                  Accepter &amp; Valider le paiement
                </button>
              </div>
            </div>
          )}

          {/* STAGE 5: COMPLETED */}
          {stage === "COMPLETED" && (
            <div className="space-y-4 text-center py-2">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-lg font-black text-slate-900">Dépannage terminé avec succès !</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Facture acquittée : 50 000 FCFA via Wave (Réf: AVY-98421).
                </p>
              </div>

              {!reviewSubmitted ? (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <p className="text-xs font-bold text-slate-800 mb-2">
                    Comment s&apos;est passée l&apos;intervention de Mamadou ?
                  </p>
                  
                  <div className="flex justify-center gap-1.5 mb-3">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        onClick={() => setRating(s)}
                        className={`text-2xl transition ${
                          s <= rating ? "text-amber-500 scale-110" : "text-slate-300"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap justify-center gap-1.5 mb-4">
                    {[
                      "Ponctuel & Rapide",
                      "Excellente expertise",
                      "Matériel professionnel",
                      "Très courtois",
                      "Prix conforme au devis",
                    ].map((tag) => {
                      const isTagSelected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          onClick={() => handleToggleTag(tag)}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full transition ${
                            isTagSelected
                              ? "bg-slate-900 text-white"
                              : "bg-white text-slate-600 border border-slate-200"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setReviewSubmitted(true)}
                    className="w-full py-2.5 bg-[#F28A38] hover:bg-[#E07A2A] text-white font-bold text-xs rounded-xl shadow-md transition"
                  >
                    Envoyer mon évaluation
                  </button>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold">
                  ✓ Merci pour votre avis ! Votre évaluation a été enregistrée sur le profil du mécanicien.
                </div>
              )}

              <button
                onClick={() => {
                  setStage("SELECTING");
                  setReviewSubmitted(false);
                  setViewMode("home");
                }}
                className="w-full py-3 bg-[#101B2A] hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition"
              >
                Retour à l&apos;accueil AVYRO
              </button>
            </div>
          )}
        </div>
      </div>

      {/* VEHICLE CONFIGURATION MODAL */}
      {showVehicleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-yango-elevated space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Véhicule à dépanner</h3>
              <button onClick={() => setShowVehicleModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {[
                { name: "Toyota Corolla 2022", plate: "CI-5491-EF", type: "Berline" },
                { name: "Peugeot 3008 2021", plate: "CI-9821-AB", type: "SUV" },
                { name: "Yamaha NMAX 155", plate: "CI-1123-M", type: "Moto" },
              ].map((v) => (
                <div
                  key={v.plate}
                  onClick={() => {
                    setVehicle(`${v.name} (${v.plate})`);
                    setShowVehicleModal(false);
                  }}
                  className="p-3 rounded-xl border border-slate-200 hover:border-[#247BCE] hover:bg-blue-50/50 cursor-pointer transition flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-900">{v.name}</p>
                    <p className="text-[10px] text-slate-500">{v.plate} • {v.type}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
