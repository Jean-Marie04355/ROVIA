"use client";

import { useState } from "react";
import { 
  Wrench, 
  MapPin, 
  Bell, 
  Search, 
  Star, 
  ShieldCheck, 
  ChevronRight, 
  Clock, 
  ArrowRight, 
  Car, 
  Truck, 
  Zap, 
  Building2, 
  HardHat, 
  Settings, 
  Flame, 
  CheckCircle2, 
  Eye, 
  Navigation, 
  Phone, 
  MessageSquare, 
  Calendar, 
  History, 
  User, 
  Home as HomeIcon, 
  ClipboardList, 
  Sparkles,
  LocateFixed,
  X,
  Compass,
  Laptop,
  Smartphone,
  Layers,
  HelpCircle,
  CreditCard
} from "lucide-react";

interface AvyroClientHomeProps {
  clientName: string;
  onStartRequest: (selectedVehicleCategory?: string) => void;
  onLogout: () => void;
}

interface MechanicItem {
  id: string;
  name: string;
  businessName: string;
  avatar: string;
  specialty: string;
  rating: number;
  reviewsCount: number;
  distance: string;
  eta: string;
  isAvailable: boolean;
  phone: string;
  zone: string;
  verifiedAdmin: boolean;
  specialtiesTags: string[];
}

export default function AvyroClientHome({ clientName, onStartRequest, onLogout }: AvyroClientHomeProps) {
  const [activeTab, setActiveTab] = useState<"home" | "requests" | "messages" | "profile">("home");
  const [selectedVehicleType, setSelectedVehicleType] = useState<string>("voiture");
  const [selectedMechanic, setSelectedMechanic] = useState<MechanicItem | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(2);
  
  // Device display mode: "auto" (responsive), "desktop" (PC forced), "mobile" (Android phone frame)
  const [deviceMode, setDeviceMode] = useState<"auto" | "desktop" | "mobile">("auto");

  // 8 Vehicle Categories (Section 2.C)
  const vehicleCategories = [
    { id: "moto", name: "Moto / Tricycle", icon: "🏍️", desc: "2 & 3 roues, scooters, tricycles" },
    { id: "voiture", name: "Voiture", icon: "🚗", desc: "Citadines, berlines, SUV, 4x4", popular: true },
    { id: "camion", name: "Camion", icon: "🚛", desc: "Poids lourds, semi-remorques" },
    { id: "tracteur", name: "Tracteur", icon: "🚜", desc: "Tracteurs agricoles, engins agraires" },
    { id: "chantier", name: "Engin chantier", icon: "🏗️", desc: "Pelleteuses, grues, bulldozers" },
    { id: "generateur", name: "Groupe électrogène", icon: "⚡", desc: "Groupes industriels & résidentiels" },
    { id: "industriel", name: "Équipement industriel", icon: "⚙️", desc: "Compresseurs, pompes, moteurs" },
    { id: "autre", name: "Autre équipement", icon: "🔧", desc: "Quad, bateau, matériel spécifique" },
  ];

  // Verified Mechanics near user (Section 2.D)
  const nearbyMechanics: MechanicItem[] = [
    {
      id: "mech-1",
      name: "Mamadou Koné",
      businessName: "Atelier Koné Dépannage Pro",
      avatar: "MK",
      specialty: "Diagnostic valise & Moteur thermique",
      rating: 4.9,
      reviewsCount: 312,
      distance: "850 m",
      eta: "3 min",
      isAvailable: true,
      phone: "+225 07 12 34 56 78",
      zone: "Cocody, Deux-Plateaux, Riviera",
      verifiedAdmin: true,
      specialtiesTags: ["Valise OBD", "Moteur", "Batterie", "Électricité"],
    },
    {
      id: "mech-2",
      name: "Ali Traoré",
      businessName: "Traoré Assistance Rapide",
      avatar: "AT",
      specialty: "Pneumatique, Géométrie & Freinage",
      rating: 4.8,
      reviewsCount: 198,
      distance: "1.4 km",
      eta: "5 min",
      isAvailable: true,
      phone: "+225 05 99 88 77 66",
      zone: "Marcory, Zone 4, Treichville",
      verifiedAdmin: true,
      specialtiesTags: ["Freins", "Pneus", "Amortisseurs", "Treuillage"],
    },
    {
      id: "mech-3",
      name: "Serge Kouassi",
      businessName: "Kouassi Dépannage 24/7",
      avatar: "SK",
      specialty: "Remorquage plateau & Climatisation",
      rating: 5.0,
      reviewsCount: 84,
      distance: "2.1 km",
      eta: "8 min",
      isAvailable: true,
      phone: "+225 01 22 33 44 55",
      zone: "Plateau, Adjamé, Yopougon",
      verifiedAdmin: true,
      specialtiesTags: ["Plateau hydraulique", "Clim auto", "Accident"],
    },
    {
      id: "mech-4",
      name: "Drissa Bamba",
      businessName: "Bamba Mécanique Diesel",
      avatar: "DB",
      specialty: "Poids lourds & Engins industriels",
      rating: 4.7,
      reviewsCount: 145,
      distance: "3.5 km",
      eta: "14 min",
      isAvailable: false,
      phone: "+225 07 44 55 66 77",
      zone: "Vridi, Port d'Abidjan",
      verifiedAdmin: true,
      specialtiesTags: ["Diesel", "Camions", "Groupes électrogènes"],
    },
  ];

  // Component representing the core contents (used both in full desktop and in mobile frame)
  const renderCoreContents = (isMobileView: boolean) => (
    <div className="space-y-6">
      {/* SECTION B : CARTE HERO « DEMANDER UN DÉPANNAGE » */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101B2A] via-[#142338] to-[#1E3A5F] p-6 lg:p-8 text-white shadow-yango-elevated border border-slate-800">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#247BCE]/25 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 right-32 w-56 h-56 bg-[#F28A38]/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#F28A38] text-white flex items-center gap-1 shadow-sm">
              <Flame className="w-3.5 h-3.5" /> Assistance d&apos;urgence 24/7
            </span>
            <span className="text-xs text-slate-300 font-medium">
              Intervention moyenne en 4 minutes
            </span>
          </div>

          <h2 className="text-2xl lg:text-3xl font-black tracking-tight leading-tight max-w-md">
            Un problème avec votre véhicule ?
          </h2>

          <p className="text-xs lg:text-sm text-slate-300 mt-2 max-w-lg leading-relaxed font-medium">
            Trouvez instantanément un mécanicien certifié près de votre position. Devis clair préalable obligatoire et paiement sécurisé.
          </p>

          <button
            onClick={() => onStartRequest(selectedVehicleType)}
            className="mt-6 w-full sm:w-auto py-4 px-8 bg-gradient-to-r from-[#F28A38] to-[#FF9B4E] hover:from-[#E07A2A] hover:to-[#F28A38] active:scale-98 text-white font-black text-sm rounded-2xl shadow-lg shadow-[#F28A38]/30 flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Wrench className="w-5 h-5" />
            <span>DEMANDER UN DÉPANNAGE IMMÉDIAT</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </section>

      {/* SECTION C : CHOIX DU VÉHICULE (8 CATÉGORIES) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base lg:text-lg font-black text-[#101B2A] tracking-tight">
              Quel véhicule souhaitez-vous dépanner ?
            </h3>
            <p className="text-xs text-slate-500 font-medium">Sélectionnez le type d&apos;engin pour adapter le matériel</p>
          </div>
          <span className="text-xs font-bold text-[#247BCE] bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
            {vehicleCategories.find((v) => v.id === selectedVehicleType)?.name}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {vehicleCategories.map((veh) => {
            const isSelected = selectedVehicleType === veh.id;
            return (
              <div
                key={veh.id}
                onClick={() => setSelectedVehicleType(veh.id)}
                className={`relative p-3.5 rounded-2xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "border-[#247BCE] bg-blue-50/70 shadow-md ring-2 ring-[#247BCE]/20 -translate-y-0.5"
                    : "border-slate-200/80 bg-white hover:border-slate-300 shadow-sm hover:shadow"
                }`}
              >
                {veh.popular && (
                  <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-wider bg-[#247BCE] text-white px-2 py-0.5 rounded-full">
                    Top
                  </span>
                )}

                <div className="text-2xl mb-1.5">{veh.icon}</div>
                <div>
                  <h4 className="text-xs font-black text-[#101B2A] leading-snug">
                    {veh.name}
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1 font-medium">
                    {veh.desc}
                  </p>
                </div>

                {isSelected && (
                  <div className="mt-2 pt-1 border-t border-[#247BCE]/30 flex items-center gap-1 text-[10px] font-bold text-[#247BCE]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Sélectionné</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION D : MÉCANICIENS À PROXIMITÉ (VÉRIFIÉS PAR L'ADMIN) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base lg:text-lg font-black text-[#101B2A] tracking-tight">
              Mécaniciens certifiés près de vous
            </h3>
            <p className="text-xs text-slate-500 font-medium">Vérifiés par l&apos;administration AVYRO</p>
          </div>

          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Profils agréés
          </span>
        </div>

        <div className="space-y-3">
          {nearbyMechanics.map((mech) => (
            <div
              key={mech.id}
              className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-yango hover:shadow-yango-elevated transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#101B2A] to-[#247BCE] text-white flex items-center justify-center font-black text-sm shadow flex-shrink-0">
                    {mech.avatar}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-black text-[#101B2A]">{mech.name}</h4>
                      <span title="Vérifié par l'administration">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium">{mech.businessName}</p>
                    <p className="text-[11px] font-bold text-[#247BCE] mt-0.5">{mech.specialty}</p>
                  </div>
                </div>

                <div className="text-right flex-shrink-0">
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-500 justify-end">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    <span>{mech.rating}</span>
                    <span className="text-slate-400 font-normal">({mech.reviewsCount})</span>
                  </div>
                  <span className="text-xs font-black text-slate-800 mt-1 block">
                    📍 {mech.distance}
                  </span>
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5">
                {mech.specialtiesTags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Actions */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${mech.isAvailable ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                  <span className="text-xs font-bold text-slate-700">
                    {mech.isAvailable ? `Disponible (${mech.eta})` : "En intervention"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedMechanic(mech)}
                    className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Voir profil</span>
                  </button>

                  <button
                    onClick={() => onStartRequest(selectedVehicleType)}
                    className="px-4 py-1.5 bg-[#247BCE] hover:bg-blue-700 text-white text-xs font-black rounded-xl shadow-sm transition flex items-center gap-1 cursor-pointer"
                  >
                    <span>Demander</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION F : ACTIVITÉS RÉCENTES */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base lg:text-lg font-black text-[#101B2A] tracking-tight">
              Activités récentes
            </h3>
            <p className="text-xs text-slate-500 font-medium">Vos derniers dépannages enregistrés</p>
          </div>

          <button
            onClick={() => setActiveTab("requests")}
            className="text-xs font-bold text-[#247BCE] hover:underline"
          >
            Voir tout
          </button>
        </div>

        <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xs font-black text-[#101B2A]">Remplacement Batterie &amp; Diagnostic Valise</h4>
              <p className="text-[11px] text-slate-500 font-medium">Toyota Corolla 2022 • 10 Nov 2026</p>
              <p className="text-[10px] text-slate-400">Intervenant : Mamadou Koné • 50 000 FCFA (Wave)</p>
            </div>
          </div>

          <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
            Terminé ✓
          </span>
        </div>
      </section>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans select-none text-slate-900 flex flex-col">
      
      {/* =========================================================================
          TOP RESPONSIVE APP BAR (DESKTOP & MOBILE NAVIGATION)
          ========================================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm px-4 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Brand Logo & Tagline */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#101B2A] to-[#247BCE] text-white flex items-center justify-center font-black text-lg shadow-md">
              <Wrench className="w-5 h-5 text-[#F28A38]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight text-[#101B2A]">AVYRO</span>
                <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wider bg-[#F28A38]/10 text-[#F28A38] px-2 py-0.5 rounded-full border border-[#F28A38]/20">
                  Dépannage Pro
                </span>
              </div>
              <p className="hidden md:block text-[11px] text-slate-500 font-medium">
                La mécanique d&apos;urgence en toute confiance
              </p>
            </div>
          </div>

          {/* Location Selector (Visible on both PC & Mobile) */}
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-slate-100 rounded-xl border border-slate-200 text-xs max-w-sm flex-1 truncate">
            <MapPin className="w-4 h-4 text-[#247BCE] flex-shrink-0" />
            <span className="font-semibold text-slate-700 truncate">
              Cocody Riviera Golf, Bd Mitterrand, Abidjan
            </span>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex-shrink-0 ml-auto">
              GPS Précis
            </span>
          </div>

          {/* Desktop Nav Links (PC Only) */}
          <nav className="hidden lg:flex items-center gap-1 text-xs font-bold text-slate-600">
            <button
              onClick={() => setActiveTab("home")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "home" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Accueil
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "requests" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Mes interventions
            </button>
            <button
              onClick={() => setActiveTab("messages")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "messages" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Messages
            </button>
            <button
              onClick={() => setActiveTab("profile")}
              className={`px-3 py-2 rounded-xl transition ${activeTab === "profile" ? "bg-slate-100 text-[#247BCE]" : "hover:text-[#101B2A]"}`}
            >
              Mon profil
            </button>
          </nav>

          {/* Right Action Controls: Device Switcher & User Profile */}
          <div className="flex items-center gap-2.5">
            {/* Device Switcher Pill (Toggle between PC and Mobile Android Simulator) */}
            <div className="hidden sm:flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-bold">
              <button
                onClick={() => setDeviceMode("desktop")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition ${
                  deviceMode === "desktop" || deviceMode === "auto"
                    ? "bg-white text-[#101B2A] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
                title="Affichage optimisé Grand Écran PC"
              >
                <Laptop className="w-3.5 h-3.5 text-[#247BCE]" />
                <span className="hidden md:inline">Version PC</span>
              </button>
              <button
                onClick={() => setDeviceMode("mobile")}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition ${
                  deviceMode === "mobile"
                    ? "bg-white text-[#101B2A] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
                title="Affichage optimisé Smartphone Android"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#F28A38]" />
                <span className="hidden md:inline">Vue Android</span>
              </button>
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setNotificationCount(0);
              }}
              className="relative p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              title="Notifications"
            >
              <Bell className="w-4 h-4 text-[#101B2A]" />
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-[#F28A38] text-white text-[8px] font-black rounded-full flex items-center justify-center animate-pulse">
                  {notificationCount}
                </span>
              )}
            </button>

            {/* User Profile Pill */}
            <div className="flex items-center gap-2 pl-1">
              <div className="w-9 h-9 rounded-xl bg-[#101B2A] text-white flex items-center justify-center font-black text-xs shadow-sm">
                {clientName.split(" ").map((n) => n[0]).join("")}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-xs font-bold text-slate-900 leading-tight">{clientName}</p>
                <p className="text-[10px] text-slate-400">Client Vérifié</p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Location Pill (< sm screens) */}
        <div className="sm:hidden mt-2.5 flex items-center justify-between px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#247BCE] flex-shrink-0" />
            <span className="font-semibold text-slate-700 truncate">
              Cocody Riviera Golf, Bd Mitterrand, Abidjan
            </span>
          </div>
          <span className="text-[10px] font-bold text-[#247BCE] bg-[#247BCE]/10 px-2 py-0.5 rounded-full flex-shrink-0">
            GPS Précis
          </span>
        </div>
      </header>

      {/* Notifications Drawer */}
      {showNotifications && (
        <div className="max-w-7xl mx-auto px-4 lg:px-8 mt-2 z-50">
          <div className="p-4 bg-white rounded-2xl shadow-yango-elevated border border-slate-200 text-xs space-y-2 max-w-md ml-auto">
            <div className="flex items-center justify-between font-bold text-slate-900 border-b pb-2">
              <span>Notifications AVYRO</span>
              <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Facture validée</p>
                <p className="text-[11px] text-emerald-700">Votre dernier dépannage a été clôturé avec succès.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MAIN BODY: SWITCH BETWEEN PC DESKTOP LAYOUT AND ANDROID SMARTPHONE SIMULATOR
          ========================================================================= */}
      
      {/* 1. SIMULATEUR ANDROID SMARTPHONE (When user chooses "Vue Android") */}
      {deviceMode === "mobile" && (
        <div className="flex-1 flex items-center justify-center p-4 lg:p-8 bg-slate-200/70">
          {/* Smartphone Frame Container */}
          <div className="relative w-full max-w-[420px] bg-white rounded-[44px] shadow-2xl border-[10px] border-slate-900 overflow-hidden flex flex-col h-[840px]">
            {/* Smartphone Speaker & Camera Notch */}
            <div className="w-full h-7 bg-slate-900 flex items-center justify-center relative">
              <div className="w-24 h-4 bg-slate-950 rounded-b-xl flex items-center justify-center">
                <div className="w-3 h-3 rounded-full bg-slate-800" />
              </div>
            </div>

            {/* Scrollable Mobile Screen */}
            <div className="flex-1 overflow-y-auto p-4 pb-24">
              {renderCoreContents(true)}
            </div>

            {/* Smartphone Bottom App Navigation Bar */}
            <nav className="absolute bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 py-2.5 px-6 flex items-center justify-between z-30">
              <button onClick={() => setActiveTab("home")} className={`flex flex-col items-center gap-0.5 ${activeTab === "home" ? "text-[#247BCE]" : "text-slate-400"}`}>
                <HomeIcon className="w-5 h-5" />
                <span className="text-[9px] font-bold">Accueil</span>
              </button>
              <button onClick={() => setActiveTab("requests")} className={`flex flex-col items-center gap-0.5 ${activeTab === "requests" ? "text-[#247BCE]" : "text-slate-400"}`}>
                <ClipboardList className="w-5 h-5" />
                <span className="text-[9px] font-bold">Demandes</span>
              </button>
              <button onClick={() => setActiveTab("messages")} className={`flex flex-col items-center gap-0.5 ${activeTab === "messages" ? "text-[#247BCE]" : "text-slate-400"}`}>
                <MessageSquare className="w-5 h-5" />
                <span className="text-[9px] font-bold">Messages</span>
              </button>
              <button onClick={() => setActiveTab("profile")} className={`flex flex-col items-center gap-0.5 ${activeTab === "profile" ? "text-[#247BCE]" : "text-slate-400"}`}>
                <User className="w-5 h-5" />
                <span className="text-[9px] font-bold">Profil</span>
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* 2. REAL RESPONSIVE LAYOUT (ADAPTS NATURALLY TO PC DESKTOP OR MOBILE SCREEN) */}
      {deviceMode !== "mobile" && (
        <div className="flex-1 max-w-7xl mx-auto w-full px-4 lg:px-8 py-6">
          
          {/* DESKTOP SPLIT VIEW (On screen >= 1024px: Left Controls & Booking, Right Full Interactive Map) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: Main actions & Content (~45% on PC, 100% on Mobile) */}
            <div className="lg:col-span-6 xl:col-span-5 space-y-6">
              {renderCoreContents(false)}
            </div>

            {/* RIGHT COLUMN: Dedicated PC Desktop Map Experience (Visible on PC >= 1024px) */}
            <div className="hidden lg:block lg:col-span-6 xl:col-span-7 sticky top-24 space-y-4">
              
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-[#101B2A] tracking-tight flex items-center gap-2">
                    <Compass className="w-5 h-5 text-[#247BCE]" />
                    <span>Radar GPS &amp; Surveillance en direct</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Visualisation en temps réel des mécaniciens certifiés à Abidjan
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    <span>3 Pros prêts à intervenir</span>
                  </span>
                </div>
              </div>

              {/* Full Interactive Desktop Map View */}
              <div className="relative w-full h-[640px] bg-slate-100 rounded-3xl border border-slate-200/80 shadow-yango-elevated overflow-hidden yango-map-bg">
                {/* SVG Vector City Map */}
                <svg className="w-full h-full object-cover" xmlns="http://www.w3.org/2000/svg">
                  {/* Water / Lagoon representation */}
                  <path
                    d="M -50,420 Q 300,340 600,440 T 1300,380 L 1300,640 L -50,640 Z"
                    fill="#E0F2FE"
                    opacity="0.9"
                  />
                  <text x="320" y="520" fill="#0284C7" fontSize="14" fontWeight="bold" opacity="0.4" letterSpacing="4">
                    LAGUNE ÉBRIÉ (ABIDJAN)
                  </text>

                  {/* Green Spaces */}
                  <rect x="60" y="60" width="220" height="150" rx="24" fill="#DCFCE7" opacity="0.7" />
                  <text x="90" y="140" fill="#15803D" fontSize="12" fontWeight="bold" opacity="0.6">Parc National du Banco</text>

                  <rect x="520" y="90" width="200" height="130" rx="24" fill="#DCFCE7" opacity="0.7" />
                  <text x="550" y="160" fill="#15803D" fontSize="12" fontWeight="bold" opacity="0.6">Golf Club Cocody</text>

                  {/* Road Network */}
                  <path d="M -50,120 L 900,450" stroke="#FFFFFF" strokeWidth="26" strokeLinecap="round" />
                  <path d="M -50,120 L 900,450" stroke="#CBD5E1" strokeWidth="16" strokeLinecap="round" />
                  <path d="M -50,120 L 900,450" stroke="#F8FAFC" strokeWidth="14" strokeLinecap="round" />

                  <path d="M 450,-50 L 300,650" stroke="#FFFFFF" strokeWidth="24" strokeLinecap="round" />
                  <path d="M 450,-50 L 300,650" stroke="#CBD5E1" strokeWidth="14" strokeLinecap="round" />
                  <path d="M 450,-50 L 300,650" stroke="#F8FAFC" strokeWidth="12" strokeLinecap="round" />
                </svg>

                {/* Client Pin */}
                <div className="absolute top-[48%] left-[52%] -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
                  <div className="relative flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-[#247BCE]/30 animate-pulse-glow" />
                    <div className="absolute w-5 h-5 rounded-full bg-[#247BCE] border-2 border-white shadow-lg" />
                  </div>
                  <div className="mt-1 bg-[#101B2A] text-white px-3 py-1 rounded-full shadow-yango text-xs font-bold flex items-center gap-1.5 border border-slate-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>Votre véhicule ({vehicleCategories.find((v) => v.id === selectedVehicleType)?.name})</span>
                  </div>
                </div>

                {/* Mechanic 1 Pin */}
                <div className="absolute top-[32%] left-[40%] flex flex-col items-center cursor-pointer group animate-float">
                  <div className="bg-white px-2.5 py-1 rounded-full shadow-md border border-slate-200 text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-1 group-hover:scale-105 transition">
                    <span className="text-amber-500">★ 4.9</span>
                    <span>• Mamadou (850 m • 3 min)</span>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-[#101B2A] text-white flex items-center justify-center shadow-yango-elevated border-2 border-white">
                    <Wrench className="w-5 h-5 text-[#F28A38]" />
                  </div>
                </div>

                {/* Mechanic 2 Pin */}
                <div className="absolute top-[42%] left-[72%] flex flex-col items-center cursor-pointer group animate-float">
                  <div className="bg-white px-2.5 py-1 rounded-full shadow-md border border-slate-200 text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-1 group-hover:scale-105 transition">
                    <span className="text-amber-500">★ 4.8</span>
                    <span>• Ali (1.4 km • 5 min)</span>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-[#101B2A] text-white flex items-center justify-center shadow-yango-elevated border-2 border-white">
                    <Wrench className="w-5 h-5 text-[#247BCE]" />
                  </div>
                </div>

                {/* Mechanic 3 Pin */}
                <div className="absolute top-[22%] left-[62%] flex flex-col items-center cursor-pointer group">
                  <div className="bg-white px-2.5 py-1 rounded-full shadow-md border border-slate-200 text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-1">
                    <span className="text-amber-500">★ 5.0</span>
                    <span>• Serge (Plateau • 8 min)</span>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-yango-elevated border-2 border-white">
                    <Car className="w-5 h-5 text-white" />
                  </div>
                </div>

                {/* Floating Map Dispatch Card on Desktop */}
                <div className="absolute bottom-6 inset-x-6 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-yango-elevated border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-orange-50 text-[#F28A38] flex items-center justify-center font-bold text-xl">
                      ⚡
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-[#101B2A]">
                        Prise en charge d&apos;urgence disponible
                      </h4>
                      <p className="text-xs text-slate-500">
                        Véhicule sélectionné : <strong className="text-slate-900">{vehicleCategories.find((v) => v.id === selectedVehicleType)?.name}</strong>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onStartRequest(selectedVehicleType)}
                    className="py-3 px-6 bg-[#247BCE] hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-2 transition cursor-pointer"
                  >
                    <span>Ouvrir la navigation GPS plein écran</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR (Hidden on large screens when not in mobile preview) */}
      {deviceMode !== "mobile" && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-yango-sheet py-2.5 px-6">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <button
              onClick={() => setActiveTab("home")}
              className={`flex flex-col items-center gap-1 py-1 transition ${
                activeTab === "home" ? "text-[#247BCE]" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <HomeIcon className={`w-5 h-5 ${activeTab === "home" ? "stroke-[2.5]" : ""}`} />
              <span className={`text-[10px] ${activeTab === "home" ? "font-black" : "font-medium"}`}>
                Accueil
              </span>
            </button>

            <button
              onClick={() => setActiveTab("requests")}
              className={`flex flex-col items-center gap-1 py-1 transition ${
                activeTab === "requests" ? "text-[#247BCE]" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <ClipboardList className={`w-5 h-5 ${activeTab === "requests" ? "stroke-[2.5]" : ""}`} />
              <span className={`text-[10px] ${activeTab === "requests" ? "font-black" : "font-medium"}`}>
                Demandes
              </span>
            </button>

            <button
              onClick={() => setActiveTab("messages")}
              className={`relative flex flex-col items-center gap-1 py-1 transition ${
                activeTab === "messages" ? "text-[#247BCE]" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <MessageSquare className={`w-5 h-5 ${activeTab === "messages" ? "stroke-[2.5]" : ""}`} />
              <span className={`text-[10px] ${activeTab === "messages" ? "font-black" : "font-medium"}`}>
                Messages
              </span>
              <span className="absolute top-0 right-1 w-2 h-2 bg-[#F28A38] rounded-full" />
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`flex flex-col items-center gap-1 py-1 transition ${
                activeTab === "profile" ? "text-[#247BCE]" : "text-slate-400 hover:text-slate-700"
              }`}
            >
              <User className={`w-5 h-5 ${activeTab === "profile" ? "stroke-[2.5]" : ""}`} />
              <span className={`text-[10px] ${activeTab === "profile" ? "font-black" : "font-medium"}`}>
                Profil
              </span>
            </button>
          </div>
        </nav>
      )}

      {/* MODAL PROFIL MÉCANICIEN */}
      {selectedMechanic && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-t-[32px] sm:rounded-3xl p-6 max-w-lg w-full shadow-yango-elevated space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#101B2A] to-[#247BCE] text-white flex items-center justify-center font-black text-lg shadow">
                  {selectedMechanic.avatar}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-black text-[#101B2A]">{selectedMechanic.name}</h3>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-slate-500 font-medium">{selectedMechanic.businessName}</p>
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-500 mt-0.5">
                    ★ {selectedMechanic.rating} ({selectedMechanic.reviewsCount} avis certifiés)
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedMechanic(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center gap-2.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Dossier professionnel et qualification validés par l&apos;administrateur AVYRO</span>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="font-bold text-slate-900 block">Zone couverte :</span>
                <span>{selectedMechanic.zone} (Arrivée estimée : {selectedMechanic.eta})</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="font-bold text-slate-900 block mb-1">Spécialités certifiées :</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMechanic.specialtiesTags.map((tag) => (
                    <span key={tag} className="bg-white border border-slate-200 text-slate-800 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <a
                href={`tel:${selectedMechanic.phone}`}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Phone className="w-4 h-4 text-emerald-600" />
                <span>Appeler</span>
              </a>

              <button
                onClick={() => {
                  setSelectedMechanic(null);
                  onStartRequest(selectedVehicleType);
                }}
                className="flex-1 py-3 bg-[#247BCE] hover:bg-blue-700 text-white font-black text-xs rounded-xl shadow-yango flex items-center justify-center gap-1.5 transition"
              >
                <span>Demander intervention</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
