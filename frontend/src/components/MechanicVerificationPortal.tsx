"use client";

import { useState } from "react";
import { Wrench, ShieldAlert, ShieldCheck, Clock, FileWarning, AlertTriangle, CheckCircle2, Lock, ToggleLeft, ToggleRight, ArrowRight, UserCheck } from "lucide-react";

export type VerificationStatus =
  | "PENDING"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "DOCUMENTS_REQUIRED"
  | "SUSPENDED";

interface MechanicVerificationPortalProps {
  initialStatus?: VerificationStatus;
  mechanicName?: string;
  onLogout: () => void;
  onGoToMechanicDashboard?: () => void;
}

export default function MechanicVerificationPortal({
  initialStatus = "PENDING",
  mechanicName = "Mamadou Koné",
  onLogout,
  onGoToMechanicDashboard,
}: MechanicVerificationPortalProps) {
  const [currentStatus, setCurrentStatus] = useState<VerificationStatus>(initialStatus);
  const [availability, setAvailability] = useState(false);

  // Status visual configurations matching the specification
  const statusConfigs: Record<
    VerificationStatus,
    {
      title: string;
      color: string;
      bgColor: string;
      borderColor: string;
      icon: any;
      description: string;
      canWork: boolean;
    }
  > = {
    PENDING: {
      title: "En attente de validation",
      color: "text-amber-400",
      bgColor: "bg-amber-500/10",
      borderColor: "border-amber-500/30",
      icon: Clock,
      description: "Votre dossier a bien été soumis. L'administrateur va examiner vos pièces justificatives sous 24 à 48 heures.",
      canWork: false,
    },
    IN_REVIEW: {
      title: "En cours de vérification",
      color: "text-sky-400",
      bgColor: "bg-sky-500/10",
      borderColor: "border-sky-500/30",
      icon: Clock,
      description: "Un administrateur examine actuellement l'authenticité de vos pièces et vos compétences déclarées.",
      canWork: false,
    },
    APPROVED: {
      title: "Compte Approuvé & Certifié",
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/10",
      borderColor: "border-emerald-500/30",
      icon: ShieldCheck,
      description: "Félicitations ! Vos documents ont été validés. Vous êtes autorisé à exercer et recevoir des demandes de clients.",
      canWork: true,
    },
    REJECTED: {
      title: "Dossier Refusé",
      color: "text-rose-400",
      bgColor: "bg-rose-500/10",
      borderColor: "border-rose-500/30",
      icon: AlertTriangle,
      description: "Votre inscription n'a pas pu être validée. Motifs : documents illisibles ou critères de qualification non atteints.",
      canWork: false,
    },
    DOCUMENTS_REQUIRED: {
      title: "Documents complémentaires requis",
      color: "text-orange-400",
      bgColor: "bg-orange-500/10",
      borderColor: "border-orange-500/30",
      icon: FileWarning,
      description: "L'administrateur a besoin d'une photo d'identité plus nette et de votre certificat d'assurance professionnelle.",
      canWork: false,
    },
    SUSPENDED: {
      title: "Compte Suspendu",
      color: "text-red-400",
      bgColor: "bg-red-500/10",
      borderColor: "border-red-500/30",
      icon: ShieldAlert,
      description: "Votre compte est temporairement suspendu suite à un signalement ou un contrôle de conformité.",
      canWork: false,
    },
  };

  const activeConfig = statusConfigs[currentStatus];
  const IconComponent = activeConfig.icon;

  const handleToggleAvailability = () => {
    if (!activeConfig.canWork) {
      alert("Action refusée : Seuls les mécaniciens approuvés par l'administrateur peuvent activer leur disponibilité.");
      return;
    }
    setAvailability(!availability);
  };

  return (
    <div className="min-h-screen bg-[#0B131E] flex flex-col justify-between p-6 max-w-2xl mx-auto">
      {/* Top Bar */}
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rovia-orange/20 border border-rovia-orange/40 flex items-center justify-center text-rovia-orange">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">Espace Mécanicien ROVIA</h1>
              <p className="text-[11px] text-slate-400">{mechanicName}</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="text-xs text-slate-400 hover:text-white px-3 py-1.5 bg-slate-900 rounded-lg border border-slate-800 transition"
          >
            Déconnexion
          </button>
        </div>

        {/* Fundamental Rule Banner */}
        <div className="mt-4 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-amber-300">RÈGLE FONDAMENTALE DE ROVIA</p>
            <p className="text-[11px] text-amber-200/90 mt-0.5 leading-relaxed">
              Aucun mécanicien ne peut exercer sur la plateforme sans <strong>validation préalable de son compte par l&apos;administrateur</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Main Status Display */}
      <div className="my-6 space-y-6">
        {/* Status Card */}
        <div className={`p-6 ${activeConfig.bgColor} border ${activeConfig.borderColor} rounded-2xl shadow-xl text-center`}>
          <div className="w-16 h-16 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-center mx-auto mb-4">
            <IconComponent className={`w-8 h-8 ${activeConfig.color}`} />
          </div>

          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-950/60 px-3 py-1 rounded-full border border-slate-800">
            Statut actuel de votre dossier
          </span>

          <h2 className={`text-2xl font-black ${activeConfig.color} mt-3`}>
            {activeConfig.title}
          </h2>

          <p className="text-xs text-slate-300 max-w-md mx-auto mt-2 leading-relaxed">
            {activeConfig.description}
          </p>
        </div>

        {/* Feature Lock Check list */}
        <div className="p-5 bg-rovia-card border border-rovia-border rounded-xl">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Fonctionnalités professionnelles
          </h3>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
              <span className="text-xs text-slate-300 font-medium">Disponibilité sur la carte GPS</span>
              {activeConfig.canWork ? (
                <button
                  onClick={handleToggleAvailability}
                  className="flex items-center gap-1.5 text-xs font-bold text-emerald-400"
                >
                  {availability ? <ToggleRight className="w-6 h-6 text-emerald-400" /> : <ToggleLeft className="w-6 h-6 text-slate-500" />}
                  <span>{availability ? "En ligne" : "Hors ligne"}</span>
                </button>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                  <Lock className="w-3 h-3" /> Verrouillé avant validation
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
              <span className="text-xs text-slate-300 font-medium">Réception des demandes de dépannage</span>
              {activeConfig.canWork ? (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Activé
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                  <Lock className="w-3 h-3" /> Verrouillé
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
              <span className="text-xs text-slate-300 font-medium">Établissement des devis &amp; Encaissement</span>
              {activeConfig.canWork ? (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Activé
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                  <Lock className="w-3 h-3" /> Verrouillé
                </span>
              )}
            </div>
          </div>

          {activeConfig.canWork && onGoToMechanicDashboard && (
            <button
              onClick={onGoToMechanicDashboard}
              className="mt-4 w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              <span>Accéder à mon tableau de bord mécanicien</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Demo Simulator: Test all 6 statuses defined in the specs */}
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
          <p className="text-xs font-bold text-slate-300 mb-2">
            ⚙️ Simulateur des 6 statuts du Cahier des Charges (Test Démo) :
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5">
            {(Object.keys(statusConfigs) as VerificationStatus[]).map((statusKey) => (
              <button
                key={statusKey}
                onClick={() => setCurrentStatus(statusKey)}
                className={`text-[11px] px-2.5 py-1.5 rounded-lg border text-left font-medium transition ${
                  currentStatus === statusKey
                    ? "bg-rovia-orange text-slate-950 border-rovia-orange font-bold"
                    : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                }`}
              >
                {statusConfigs[statusKey].title}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-slate-500 pt-3">
        ROVIA Platform • Conformité &amp; Sécurité des Interventions
      </div>
    </div>
  );
}
