"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import RoleChoice from "@/components/RoleChoice";
import ClientRegister from "@/components/ClientRegister";
import MechanicRegister from "@/components/MechanicRegister";
import LoginScreen from "@/components/LoginScreen";
import { AuthenticatedUser, fetchCurrentUser, logoutUser } from "@/lib/api";
import {
  Wrench,
  User,
  ArrowRight,
  ShieldCheck,
  LogOut,
  MapPin,
  Clock,
  CheckCircle2,
  Phone,
  Navigation,
  Star,
  Lock,
} from "lucide-react";

type AppView =
  | "portal"
  | "role_choice"
  | "client_register"
  | "mechanic_register"
  | "login";

const HERO_SLIDES = [
  {
    src: "/images/mechanic-client.jpg",
    alt: "Mécanicien agréé ROVIA expliquant le diagnostic à une cliente devant son véhicule",
    badge: "Intervention en direct • Cotonou",
    title: "Diagnostic sur place avec le client",
    subtitle: "Explication claire sur tablette • Appel & Chat intégrés",
  },
  {
    src: "/images/diagnostic-moteur.jpg",
    alt: "Mécanicien et automobiliste inspectant ensemble le moteur sous le capot",
    badge: "Inspection moteur • Transparence",
    title: "Vérification complète sous le capot",
    subtitle: "Constat réel devant vous • Tarif diagnostic fixe",
  },
  {
    src: "/images/depannage-route.jpg",
    alt: "Dépannage routier et assistance pneu sur la voie publique",
    badge: "Assistance route • 24h/24",
    title: "Dépannage rapide au bord de la route",
    subtitle: "Dépanneur géolocalisé à proximité • Arrivée express",
  },
  {
    src: "/images/intervention-roue.jpg",
    alt: "Mécanicien équipé intervenant sur une roue de véhicule",
    badge: "Outillage professionnel",
    title: "Intervention équipée sur place",
    subtitle: "Crevaison, batterie, moteur • Déplacement offert (0 F)",
  },
];

export default function RoviaApp() {
  const router = useRouter();
  const [currentView, setCurrentView] = useState<AppView>("portal");
  const [loginRole, setLoginRole] = useState<"CLIENT" | "MECHANIC" | "ADMIN">("CLIENT");
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const [activeSlide, setActiveSlide] = useState<number>(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchCurrentUser().then((user) => {
      if (user) setCurrentUser(user);
    });

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const loginParam = params.get("login")?.toUpperCase();
      const registerParam = params.get("register")?.toUpperCase();

      if (loginParam === "CLIENT" || loginParam === "MECHANIC" || loginParam === "ADMIN") {
        setLoginRole(loginParam);
        setCurrentView("login");
      } else if (registerParam === "CLIENT") {
        setCurrentView("client_register");
      } else if (registerParam === "MECHANIC") {
        setCurrentView("mechanic_register");
      }
    }
  }, []);

  const openSpace = (targetRole: "CLIENT" | "MECHANIC" | "ADMIN") => {
    if (currentUser && currentUser.role === targetRole) {
      if (targetRole === "CLIENT") router.push("/client");
      else if (targetRole === "MECHANIC") router.push("/mechanic");
      else router.push("/admin");
      return;
    }
    setLoginRole(targetRole);
    setCurrentView("login");
  };

  const handleClientRegisterSuccess = (user: AuthenticatedUser) => {
    setCurrentUser(user);
    router.push("/client");
  };

  const handleMechanicRegisterSuccess = (user: AuthenticatedUser) => {
    setCurrentUser(user);
    router.push("/mechanic");
  };

  const handleLoginSuccess = (role: "CLIENT" | "MECHANIC" | "ADMIN", user: AuthenticatedUser) => {
    setCurrentUser(user);
    if (role === "CLIENT") {
      router.push("/client");
    } else if (role === "MECHANIC") {
      router.push("/mechanic");
    } else {
      router.push("/admin");
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setCurrentUser(null);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {currentView === "portal" && (
        <div className="flex flex-col min-h-screen">
          {/* =============================================================== */}
          {/* NAVBAR PROFESSIONNELLE                                          */}
          {/* =============================================================== */}
          <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#101B2A] text-white flex items-center justify-center font-black text-xs tracking-wider shadow-sm">
                  RO
                </div>
                <div>
                  <span className="text-lg font-black tracking-tight text-[#101B2A] block leading-none">
                    ROVIA
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    Assistance Routière • Cotonou
                  </span>
                </div>
              </div>

              <nav className="hidden md:flex items-center gap-7 text-xs font-bold text-slate-600">
                <a href="#comment-ca-marche" className="hover:text-[#247BCE] transition">
                  Comment ça marche
                </a>
                <a href="#tarifs" className="hover:text-[#247BCE] transition">
                  Tarifs officiels
                </a>
                <a href="#espace-pro" className="hover:text-[#247BCE] transition">
                  Devenir dépanneur
                </a>
              </nav>

              <div className="flex items-center gap-2.5">
                {currentUser ? (
                  <>
                    <button
                      onClick={() => openSpace(currentUser.role)}
                      className="px-4 py-2 bg-[#247BCE] hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <span>Mon espace ({currentUser.firstName})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleLogout}
                      title="Se déconnecter"
                      className="p-2 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 rounded-xl transition cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setLoginRole("CLIENT");
                        setCurrentView("login");
                      }}
                      className="px-4 py-2 text-slate-700 hover:text-[#101B2A] hover:bg-slate-100 text-xs font-bold rounded-xl transition cursor-pointer"
                    >
                      Connexion
                    </button>
                    <button
                      onClick={() => setCurrentView("role_choice")}
                      className="px-4 py-2 bg-[#101B2A] hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
                    >
                      Créer un compte
                    </button>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* =============================================================== */}
          {/* HERO SECTION ÉDITORIALE & PRO                                   */}
          {/* =============================================================== */}
          <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pt-12 pb-16 sm:pt-16 sm:pb-24">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Colonne gauche : Proposition de valeur */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-[#247BCE] text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Service disponible 24h/24 et 7j/7 à Cotonou &amp; environs</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-[#101B2A] tracking-tight leading-[1.12]">
                  En panne sur la route ?{" "}
                  <span className="text-[#247BCE]">Un mécanicien agréé</span> vous rejoint en quelques minutes.
                </h1>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  ROVIA vous met instantanément en relation avec les mécaniciens et dépanneurs certifiés les plus proches. Suivez leur arrivée en direct sur la carte avec des frais de diagnostic transparents et{" "}
                  <strong className="text-slate-900">0 FCFA de frais de déplacement</strong>.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <button
                    onClick={() => openSpace("CLIENT")}
                    className="px-6 py-3.5 bg-[#247BCE] hover:bg-blue-700 text-white text-sm font-black rounded-2xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>
                      {currentUser?.role === "CLIENT" ? "Accéder à mon espace Client" : "Demander un dépannage"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => openSpace("MECHANIC")}
                    className="px-6 py-3.5 bg-white hover:bg-slate-50 text-[#101B2A] border border-slate-300 text-sm font-bold rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4 text-[#F28A38]" />
                    <span>Espace Mécanicien Pro</span>
                  </button>
                </div>

                {!currentUser && (
                  <p className="text-xs text-slate-500">
                    Pas encore inscrit ?{" "}
                    <button
                      onClick={() => setCurrentView("client_register")}
                      className="text-[#247BCE] font-bold hover:underline cursor-pointer"
                    >
                      Inscription client gratuite (30 s)
                    </button>{" "}
                    •{" "}
                    <button
                      onClick={() => setCurrentView("mechanic_register")}
                      className="text-[#F28A38] font-bold hover:underline cursor-pointer"
                    >
                      Rejoindre en tant que mécanicien
                    </button>
                  </p>
                )}

                {/* Chiffres clés de confiance */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/80 max-w-lg">
                  <div>
                    <strong className="text-xl sm:text-2xl font-black text-[#101B2A] block">0 FCFA</strong>
                    <span className="text-[11px] font-medium text-slate-500">Déplacement offert</span>
                  </div>
                  <div>
                    <strong className="text-xl sm:text-2xl font-black text-[#247BCE] block">1 500 F+</strong>
                    <span className="text-[11px] font-medium text-slate-500">Tarif diagnostic fixe</span>
                  </div>
                  <div>
                    <strong className="text-xl sm:text-2xl font-black text-emerald-600 block">100%</strong>
                    <span className="text-[11px] font-medium text-slate-500">Pros vérifiés &amp; GPS</span>
                  </div>
                </div>
              </div>

              {/* Colonne droite : Carrousel automatique 4 images (défilement toutes les 5 s) */}
              <div className="lg:col-span-5">
                <div className="relative rounded-[28px] overflow-hidden shadow-2xl border border-slate-200 bg-slate-900 aspect-[4/5] max-h-[480px] w-full">
                  {HERO_SLIDES.map((slide, index) => (
                    <img
                      key={slide.src}
                      src={slide.src}
                      alt={slide.alt}
                      className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ${
                        index === activeSlide ? "opacity-100 scale-100" : "opacity-0 scale-105 pointer-events-none"
                      }`}
                    />
                  ))}

                  {/* Dégradé discret en bas pour la lisibilité */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101B2A]/90 via-[#101B2A]/20 to-transparent pointer-events-none" />

                  {/* Badge supérieur : Intervention vérifiée */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-10">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#101B2A] text-[11px] font-black shadow-md">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{HERO_SLIDES[activeSlide].badge}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#101B2A]/85 backdrop-blur-md text-amber-400 text-[11px] font-black shadow-md">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span>4.9</span>
                    </span>
                  </div>

                  {/* Carte d'information discrète + indicateurs de carrousel en bas */}
                  <div className="absolute bottom-4 left-4 right-4 z-10 space-y-2.5">
                    <div className="p-4 rounded-2xl bg-white/95 backdrop-blur-md shadow-xl border border-white/60 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#247BCE] text-white flex items-center justify-center flex-shrink-0">
                          <ShieldCheck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-black text-[#101B2A] block leading-tight truncate">
                            {HERO_SLIDES[activeSlide].title}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#247BCE] flex-shrink-0" />
                            <span className="truncate">{HERO_SLIDES[activeSlide].subtitle}</span>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 text-[11px]">
                        <span className="font-bold text-slate-600 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#247BCE]" />
                          <span>Arrivée rapide</span>
                        </span>
                        <span className="font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          <span>Déplacement offert (0 F)</span>
                        </span>
                      </div>
                    </div>

                    {/* Points indicateurs (4 slides) */}
                    <div className="flex items-center justify-center gap-1.5">
                      {HERO_SLIDES.map((slide, index) => (
                        <button
                          key={slide.src}
                          type="button"
                          onClick={() => setActiveSlide(index)}
                          aria-label={`Afficher l'image ${index + 1}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            index === activeSlide
                              ? "w-7 bg-white shadow-sm"
                              : "w-2 bg-white/50 hover:bg-white/80"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* =============================================================== */}
          {/* COMMENT ÇA MARCHE (3 ÉTAPES CLAIRES)                            */}
          {/* =============================================================== */}
          <section id="comment-ca-marche" className="py-16 bg-slate-50 border-y border-slate-200/80">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-10">
              <div className="max-w-2xl space-y-2">
                <span className="text-[11px] font-black uppercase tracking-widest text-[#247BCE]">
                  Simple, rapide et sans surprise
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-[#101B2A]">
                  Comment fonctionne ROVIA ?
                </h2>
                <p className="text-sm text-slate-600">
                  Trois étapes suffisent pour recevoir l&apos;assistance d&apos;un professionnel près de votre position.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
                  <span className="inline-flex w-9 h-9 rounded-xl bg-blue-50 text-[#247BCE] font-black text-sm items-center justify-center">
                    01
                  </span>
                  <h3 className="text-base font-black text-[#101B2A]">Signalez votre panne</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Précisez votre quartier ou activez le GPS, sélectionnez la catégorie d&apos;engin et indiquez la marque, couleur et immatriculation.
                  </p>
                </div>

                <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
                  <span className="inline-flex w-9 h-9 rounded-xl bg-orange-50 text-[#F28A38] font-black text-sm items-center justify-center">
                    02
                  </span>
                  <h3 className="text-base font-black text-[#101B2A]">Mise en relation immédiate</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Consultez les mécaniciens actifs autour de vous en direct. Dès qu&apos;un dépanneur accepte, suivez son trajet et échangez par appel ou message.
                  </p>
                </div>

                <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
                  <span className="inline-flex w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 font-black text-sm items-center justify-center">
                    03
                  </span>
                  <h3 className="text-base font-black text-[#101B2A]">Diagnostic transparent</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Le mécanicien réalise le diagnostic sur place. Vous ne réglez que le tarif officiel fixe de diagnostic (déplacement 100% offert).
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* =============================================================== */}
          {/* TARIFS OFFICIELS GARANTIS                                       */}
          {/* =============================================================== */}
          <section id="tarifs" className="py-16 bg-white">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2">
                  <span className="text-[11px] font-black uppercase tracking-widest text-emerald-600">
                    Grille tarifaire officielle ROVIA
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-[#101B2A]">
                    Des frais de diagnostic fixes et transparents
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black self-start">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Déplacement du mécanicien offert (0 FCFA)</span>
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { icon: "🏍️", title: "Moto / Tricycle", fee: "1 500 FCFA", desc: "2 & 3 roues, scooters" },
                  { icon: "🚗", title: "Voiture / SUV", fee: "3 000 FCFA", desc: "Berlines, citadines, 4x4" },
                  { icon: "🚛", title: "Camion / Tracteur", fee: "5 000 FCFA", desc: "Poids lourds & agricoles" },
                  { icon: "🏗️", title: "Engin de chantier", fee: "7 000 FCFA", desc: "Grues, pelleteuses, BTP" },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-5 rounded-3xl border border-slate-200 bg-slate-50/60 hover:border-[#247BCE] transition space-y-2"
                  >
                    <span className="text-2xl block">{item.icon}</span>
                    <h3 className="text-sm font-black text-[#101B2A]">{item.title}</h3>
                    <p className="text-[11px] text-slate-500">{item.desc}</p>
                    <div className="pt-2">
                      <span className="text-lg font-black text-[#247BCE]">{item.fee}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* =============================================================== */}
          {/* SECTION PARTENAIRES MÉCANICIENS PRO                             */}
          {/* =============================================================== */}
          <section id="espace-pro" className="pb-16 pt-4 px-5 sm:px-8">
            <div className="max-w-6xl mx-auto bg-[#101B2A] text-white rounded-[32px] p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-xl">
              <div className="space-y-3 max-w-xl">
                <span className="text-[11px] font-black uppercase tracking-widest text-[#F28A38]">
                  Réseau Professionnel ROVIA
                </span>
                <h2 className="text-2xl sm:text-3xl font-black leading-tight">
                  Vous êtes mécanicien ou responsable d&apos;atelier à Cotonou ?
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Recevez en temps réel les appels de dépannage dans votre zone via votre téléphone, naviguez vers le client avec votre GPS et développez votre clientèle avec le label{" "}
                  <strong className="text-white">Mécanicien Agréé ROVIA</strong>.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                <button
                  onClick={() => setCurrentView("mechanic_register")}
                  className="px-6 py-3.5 bg-[#F28A38] hover:bg-[#E07A2A] text-white text-xs font-black rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Wrench className="w-4 h-4" />
                  <span>Devenir partenaire agréé</span>
                </button>
                <button
                  onClick={() => openSpace("MECHANIC")}
                  className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold rounded-2xl transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Connexion Espace Pro</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          {/* =============================================================== */}
          {/* PIED DE PAGE SOBRE                                              */}
          {/* =============================================================== */}
          <footer className="mt-auto border-t border-slate-200 bg-slate-50 py-6">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <span className="font-black text-[#101B2A]">ROVIA</span>
                <span>• Assistance &amp; Diagnostic Automobile • Cotonou, Bénin</span>
              </div>

              <div className="flex items-center gap-5">
                <button
                  onClick={() => openSpace("CLIENT")}
                  className="hover:text-slate-900 font-semibold transition cursor-pointer flex items-center gap-1"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Client</span>
                </button>
                <button
                  onClick={() => openSpace("MECHANIC")}
                  className="hover:text-slate-900 font-semibold transition cursor-pointer flex items-center gap-1"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Mécanicien</span>
                </button>
                <button
                  onClick={() => openSpace("ADMIN")}
                  className="hover:text-slate-900 font-semibold transition cursor-pointer flex items-center gap-1 text-slate-400"
                >
                  <Lock className="w-3 h-3" />
                  <span>Administration</span>
                </button>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* 2. ÉCRAN DE CONNEXION STRICTE */}
      {currentView === "login" && (
        <LoginScreen
          initialRole={loginRole}
          onBack={() => setCurrentView("portal")}
          onLoginSuccess={handleLoginSuccess}
          onGoToRegister={(preferred) =>
            setCurrentView(
              preferred === "MECHANIC"
                ? "mechanic_register"
                : preferred === "CLIENT"
                ? "client_register"
                : "role_choice"
            )
          }
        />
      )}

      {/* 3. CHOIX DU RÔLE LORS DE L'INSCRIPTION */}
      {currentView === "role_choice" && (
        <RoleChoice
          onSelectClient={() => setCurrentView("client_register")}
          onSelectMechanic={() => setCurrentView("mechanic_register")}
          onGoToLogin={() => setCurrentView("login")}
        />
      )}

      {/* 4. INSCRIPTION CLIENT */}
      {currentView === "client_register" && (
        <ClientRegister
          onBack={() => setCurrentView("portal")}
          onSuccess={handleClientRegisterSuccess}
          onGoToLogin={() => {
            setLoginRole("CLIENT");
            setCurrentView("login");
          }}
        />
      )}

      {/* 5. INSCRIPTION MÉCANICIEN */}
      {currentView === "mechanic_register" && (
        <MechanicRegister
          onBack={() => setCurrentView("portal")}
          onSuccess={handleMechanicRegisterSuccess}
          onGoToLogin={() => {
            setLoginRole("MECHANIC");
            setCurrentView("login");
          }}
        />
      )}
    </div>
  );
}
