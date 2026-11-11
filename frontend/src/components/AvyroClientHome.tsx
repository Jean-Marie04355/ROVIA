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
  AlertCircle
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

  // 8 Vehicle Categories defined in section 2.C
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans select-none text-slate-900">
      
      {/* =========================================================================
          SECTION A : EN-TÊTE PERSONNALISÉ
          ========================================================================= */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 py-3.5 shadow-sm">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          {/* User Profile Avatar & Greeting */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#101B2A] to-[#247BCE] text-white flex items-center justify-center font-black text-sm shadow-md">
                {clientName.split(" ").map((n) => n[0]).join("")}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-base font-black text-[#101B2A] leading-tight">
                  Bonjour, {clientName.split(" ")[0]} 👋
                </h1>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Où avez-vous besoin d&apos;assistance aujourd&apos;hui ?
              </p>
            </div>
          </div>

          {/* Right Actions: Notifications & Location */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setNotificationCount(0);
              }}
              className="relative p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              title="Notifications"
            >
              <Bell className="w-5 h-5 text-[#101B2A]" />
              {notificationCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#F28A38] text-white text-[9px] font-black rounded-full flex items-center justify-center animate-pulse">
                  {notificationCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Location GPS Live Indicator Pill */}
        <div className="max-w-xl mx-auto mt-2.5 flex items-center justify-between px-3.5 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#247BCE] animate-ping flex-shrink-0" />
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
        <div className="max-w-xl mx-auto px-4 mt-2">
          <div className="p-4 bg-white rounded-2xl shadow-yango-elevated border border-slate-200 text-xs space-y-2">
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
                <p className="text-[11px] text-emerald-700">Votre dernier dépannage batterie a été clôturé avec succès.</p>
              </div>
            </div>
            <div className="p-2.5 bg-blue-50 text-blue-800 rounded-xl border border-blue-100 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#247BCE] flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Nouveaux mécaniciens certifiés</p>
                <p className="text-[11px] text-blue-700">3 nouveaux professionnels qualifiés ont rejoint votre zone Cocody.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 1: ACCUEIL PRINCIPALE (Sections B, C, D, E, F)
          ========================================================================= */}
      {activeTab === "home" && (
        <main className="max-w-xl mx-auto px-4 pt-4 space-y-6">

          {/* =========================================================================
              SECTION B : CARTE PRINCIPALE « DEMANDER UN DÉPANNAGE »
              ========================================================================= */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101B2A] via-[#142338] to-[#1E3A5F] p-6 text-white shadow-yango-elevated border border-slate-800">
            {/* Ambient Background Glows */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#247BCE]/25 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
            <div className="absolute bottom-0 right-20 w-48 h-48 bg-[#F28A38]/20 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#F28A38] text-white flex items-center gap-1 shadow-sm">
                  <Flame className="w-3 h-3" /> Assistance 24h/7j
                </span>
                <span className="text-[11px] text-slate-300 font-medium">Mise en relation en 2 min</span>
              </div>

              <h2 className="text-2xl font-black tracking-tight leading-tight max-w-xs">
                Un problème avec votre véhicule ?
              </h2>

              <p className="text-xs text-slate-300 mt-2 max-w-sm leading-relaxed font-medium">
                Trouvez immédiatement un mécanicien agréé près de vous avec devis garanti et suivi GPS en temps réel.
              </p>

              {/* Main Action Button */}
              <button
                onClick={() => onStartRequest(selectedVehicleType)}
                className="mt-5 w-full py-4 px-6 bg-gradient-to-r from-[#F28A38] to-[#FF9B4E] hover:from-[#E07A2A] hover:to-[#F28A38] active:scale-98 text-white font-black text-sm rounded-2xl shadow-lg shadow-[#F28A38]/30 flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5"
              >
                <Wrench className="w-5 h-5 text-white" />
                <span>DEMANDER UN DÉPANNAGE IMMÉDIAT</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </section>

          {/* =========================================================================
              SECTION C : CHOIX DU VÉHICULE (8 CATÉGORIES)
              ========================================================================= */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#101B2A] tracking-tight">
                  Quel véhicule souhaitez-vous dépanner ?
                </h3>
                <p className="text-xs text-slate-500 font-medium">Sélectionnez la catégorie concernée</p>
              </div>
              <span className="text-xs font-bold text-[#247BCE]">
                {vehicleCategories.find((v) => v.id === selectedVehicleType)?.name}
              </span>
            </div>

            {/* Grid of 8 Vehicle Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {vehicleCategories.map((veh) => {
                const isSelected = selectedVehicleType === veh.id;
                return (
                  <div
                    key={veh.id}
                    onClick={() => setSelectedVehicleType(veh.id)}
                    className={`relative p-3 rounded-2xl border-2 transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "border-[#247BCE] bg-blue-50/60 shadow-md ring-2 ring-[#247BCE]/20 -translate-y-0.5"
                        : "border-slate-200/80 bg-white hover:border-slate-300 shadow-sm"
                    }`}
                  >
                    {veh.popular && (
                      <span className="absolute top-1.5 right-1.5 text-[8px] font-black uppercase tracking-wider bg-[#247BCE] text-white px-1.5 py-0.5 rounded-full">
                        Top
                      </span>
                    )}

                    <div className="text-2xl mb-1">{veh.icon}</div>
                    <div>
                      <h4 className="text-xs font-black text-[#101B2A] leading-snug">
                        {veh.name}
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                        {veh.desc}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="mt-2 pt-1 border-t border-[#247BCE]/30 flex items-center gap-1 text-[10px] font-bold text-[#247BCE]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Sélectionné</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* =========================================================================
              SECTION E : CARTE GÉOGRAPHIQUE INTERACTIVE (AVEC REDIRECTION VERS YANGO TRACKING)
              ========================================================================= */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#101B2A] tracking-tight">
                  Carte des mécaniciens en direct
                </h3>
                <p className="text-xs text-slate-500 font-medium">3 professionnels validés à moins de 2 km</p>
              </div>

              <button
                onClick={() => onStartRequest(selectedVehicleType)}
                className="text-xs font-bold text-[#247BCE] hover:underline flex items-center gap-1"
              >
                <span>Agrandir</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Interactive Vector Map Mini-Card */}
            <div 
              onClick={() => onStartRequest(selectedVehicleType)}
              className="relative w-full h-52 bg-slate-100 rounded-3xl border border-slate-200 shadow-yango overflow-hidden cursor-pointer group"
            >
              {/* Map Canvas Background */}
              <svg className="w-full h-full object-cover" xmlns="http://www.w3.org/2000/svg">
                {/* River */}
                <path d="M -20,180 Q 200,120 400,190 T 800,140 L 800,240 L -20,240 Z" fill="#E0F2FE" opacity="0.8" />
                {/* Streets */}
                <path d="M 0,90 L 600,130" stroke="#FFFFFF" strokeWidth="18" />
                <path d="M 0,90 L 600,130" stroke="#CBD5E1" strokeWidth="10" />
                <path d="M 300,-10 L 250,220" stroke="#FFFFFF" strokeWidth="16" />
                <path d="M 300,-10 L 250,220" stroke="#CBD5E1" strokeWidth="8" />
              </svg>

              {/* Client Pin */}
              <div className="absolute top-[48%] left-[50%] -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
                <div className="relative flex items-center justify-center">
                  <div className="w-7 h-7 rounded-full bg-[#247BCE]/30 animate-ping" />
                  <div className="absolute w-4 h-4 rounded-full bg-[#247BCE] border-2 border-white shadow-md" />
                </div>
                <span className="text-[9px] font-black bg-[#101B2A] text-white px-2 py-0.5 rounded-full shadow mt-1">Vous</span>
              </div>

              {/* Nearby Mechanics on Map */}
              <div className="absolute top-[28%] left-[32%] flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-[#101B2A] text-white flex items-center justify-center shadow-md border-2 border-white">
                  <Wrench className="w-4 h-4 text-[#F28A38]" />
                </div>
                <span className="text-[8px] font-bold text-slate-800 bg-white px-1.5 rounded shadow mt-0.5">Mamadou (850 m)</span>
              </div>

              <div className="absolute top-[38%] left-[72%] flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-[#101B2A] text-white flex items-center justify-center shadow-md border-2 border-white">
                  <Wrench className="w-4 h-4 text-[#247BCE]" />
                </div>
                <span className="text-[8px] font-bold text-slate-800 bg-white px-1.5 rounded shadow mt-0.5">Ali (1.4 km)</span>
              </div>

              {/* Tap to open overlay indicator */}
              <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-1.5 text-xs font-bold text-[#101B2A] group-hover:scale-105 transition">
                <Compass className="w-4 h-4 text-[#247BCE]" />
                <span>Ouvrir la navigation GPS</span>
              </div>
            </div>
          </section>

          {/* =========================================================================
              SECTION D : MÉCANICIENS À PROXIMITÉ (PROFILS VÉRIFIÉS PAR L'ADMIN)
              ========================================================================= */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#101B2A] tracking-tight">
                  Mécaniciens certifiés près de vous
                </h3>
                <p className="text-xs text-slate-500 font-medium">Validés administrativement selon les règles AVYRO</p>
              </div>

              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Profils vérifiés
              </span>
            </div>

            {/* Mechanics Cards Carousel / List */}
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

                  {/* Specialty Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {mech.specialtiesTags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${mech.isAvailable ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                      <span className="text-xs font-bold text-slate-700">
                        {mech.isAvailable ? `Disponible (${mech.eta})` : "En mission"}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedMechanic(mech)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Voir profil</span>
                      </button>

                      <button
                        onClick={() => onStartRequest(selectedVehicleType)}
                        className="px-3.5 py-1.5 bg-[#247BCE] hover:bg-blue-700 text-white text-xs font-black rounded-xl shadow-sm transition flex items-center gap-1"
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

          {/* =========================================================================
              SECTION F : HISTORIQUE DES INTERVENTIONS (ACTIVITÉS RÉCENTES)
              ========================================================================= */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-[#101B2A] tracking-tight">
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

            {/* Last Intervention Item */}
            <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-[#101B2A]">Remplacement Batterie &amp; Diagnostic</h4>
                  <p className="text-[11px] text-slate-500 font-medium">Toyota Corolla 2022 • 10 Nov 2026</p>
                  <p className="text-[10px] text-slate-400">Intervenant : Mamadou Koné • 50 000 FCFA (Wave)</p>
                </div>
              </div>

              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                Terminé ✓
              </span>
            </div>
          </section>

        </main>
      )}

      {/* =========================================================================
          TAB 2: MES DEMANDES (HISTORIQUE COMPLET)
          ========================================================================= */}
      {activeTab === "requests" && (
        <main className="max-w-xl mx-auto px-4 pt-6 space-y-4">
          <h2 className="text-xl font-black text-[#101B2A]">Mes demandes &amp; Historique</h2>
          <p className="text-xs text-slate-500 font-medium">Suivez vos interventions actives et passées sur AVYRO.</p>

          <div className="space-y-3 pt-2">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <h4 className="text-xs font-black text-slate-900">Panne Moteur &amp; Batterie (Toyota Corolla)</h4>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Intervenant : Mamadou Koné • Cocody Riviera</p>
                <p className="text-[10px] text-slate-400">Devis validé : 50 000 FCFA • Évaluation 5★ déposée</p>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Clôturée
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <h4 className="text-xs font-black text-slate-900">Crevaison pneu avant droit (Peugeot 3008)</h4>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Intervenant : Ali Traoré • Zone 4 Marcory</p>
                <p className="text-[10px] text-slate-400">18 Oct 2026 • 15 000 FCFA (Orange Money)</p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                Archivée
              </span>
            </div>
          </div>
        </main>
      )}

      {/* =========================================================================
          TAB 3: MESSAGES (COMMUNICATION AVEC LE MÉCANICIEN)
          ========================================================================= */}
      {activeTab === "messages" && (
        <main className="max-w-xl mx-auto px-4 pt-6 space-y-4">
          <h2 className="text-xl font-black text-[#101B2A]">Messagerie Sécurisée</h2>
          <p className="text-xs text-slate-500 font-medium">Échangez en direct avec vos mécaniciens certifiés.</p>

          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3 cursor-pointer hover:bg-slate-50">
            <div className="w-12 h-12 rounded-2xl bg-[#101B2A] text-white flex items-center justify-center font-bold">
              MK
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-black text-slate-900">Mamadou Koné (Pro)</h4>
                <span className="text-[10px] text-slate-400">Hier</span>
              </div>
              <p className="text-xs text-slate-600 truncate mt-0.5">
                « Bonjour, j&apos;ai bien reçu votre demande et la batterie VARTA est prête. »
              </p>
            </div>
          </div>
        </main>
      )}

      {/* =========================================================================
          TAB 4: PROFIL DU CLIENT
          ========================================================================= */}
      {activeTab === "profile" && (
        <main className="max-w-xl mx-auto px-4 pt-6 space-y-4">
          <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-yango text-center space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#101B2A] to-[#247BCE] text-white flex items-center justify-center font-black text-xl mx-auto shadow-md">
              {clientName.split(" ").map((n) => n[0]).join("")}
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">{clientName}</h2>
              <p className="text-xs text-slate-500">+225 07 00 00 00 • Compte Client Vérifié</p>
            </div>
            <div className="pt-2 flex justify-center gap-2">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                OTP Téléphone Confirmé ✓
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs font-bold text-slate-700">
            <button onClick={() => onStartRequest(selectedVehicleType)} className="w-full p-4 text-left flex justify-between items-center hover:bg-slate-50">
              <span>Mes véhicules enregistrés (3)</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button className="w-full p-4 text-left flex justify-between items-center hover:bg-slate-50">
              <span>Moyens de paiement (Wave, OM, CB)</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button className="w-full p-4 text-left flex justify-between items-center hover:bg-slate-50">
              <span>Sécurité &amp; Mot de passe</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button onClick={onLogout} className="w-full p-4 text-left flex justify-between items-center text-rose-600 hover:bg-rose-50">
              <span>Se déconnecter de mon compte</span>
              <ChevronRight className="w-4 h-4 text-rose-400" />
            </button>
          </div>
        </main>
      )}

      {/* =========================================================================
          SECTION G : NAVIGATION INFÉRIEURE FIXE (4 ONGLETS)
          ========================================================================= */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-yango-sheet py-2 px-6">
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
              Mes demandes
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

      {/* =========================================================================
          MODAL DÉTAILS MÉCANICIEN (SECTION 2.D)
          ========================================================================= */}
      {selectedMechanic && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-t-[32px] sm:rounded-3xl p-6 max-w-lg w-full shadow-yango-elevated space-y-4 max-h-[85vh] overflow-y-auto">
            {/* Modal Header */}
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

            {/* Validation Notice */}
            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Dossier professionnel et qualification validés par l&apos;administrateur AVYRO</span>
            </div>

            {/* Details */}
            <div className="space-y-2 text-xs text-slate-700">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="font-bold text-slate-900 block">Zone d&apos;intervention couverte :</span>
                <span>{selectedMechanic.zone} (Arrivée estimée : {selectedMechanic.eta})</span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="font-bold text-slate-900 block mb-1">Spécialités d&apos;intervention :</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMechanic.specialtiesTags.map((tag) => (
                    <span key={tag} className="bg-white border border-slate-200 text-slate-800 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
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
