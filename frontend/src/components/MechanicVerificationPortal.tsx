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
      color: "text-amber-600",
      bgColor: "bg-amber-50",
      borderColor: "border-amber-200",
      icon: Clock,
      description: "Votre dossier a bien été soumis. L'administrateur va examiner vos pièces justificatives sous 24 à 48 heures.",
      canWork: false,
    },
    IN_REVIEW: {
      title: "En cours de vérification",
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      icon: Clock,
      description: "Un administrateur examine actuellement l'authenticité de vos pièces et vos compétences déclarées.",
      canWork: false,
    },
    APPROVED: {
      title: "Compte Approuvé & Certifié",
      color: "text-emerald-700",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-200",
      icon: ShieldCheck,
      description: "Félicitations ! Vos documents ont été validés. Vous êtes autorisé à exercer et recevoir des demandes de clients.",
      canWork: true,
    },
    REJECTED: {
      title: "Dossier Refusé",
      color: "text-rose-700",
      bgColor: "bg-rose-50",
      borderColor: "border-rose-200",
      icon: AlertTriangle,
      description: "Votre inscription n'a pas pu être validée. Motifs : documents illisibles ou critères de qualification non atteints.",
      canWork: false,
    },
    DOCUMENTS_REQUIRED: {
      title: "Documents complémentaires requis",
      color: "text-orange-700",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
      icon: FileWarning,
      description: "L'administrateur a besoin d'une photo d'identité plus nette et de votre certificat d'assurance professionnelle.",
      canWork: false,
    },
    SUSPENDED: {
      title: "Compte Suspendu",
      color: "text-red-700",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-2xl mx-auto">
      {/* Top Bar */}
      <div>
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md">
              <Wrench className="w-5 h-5 text-rose-500" />
            </div>
            <div>
              <h1 className="text-base font-black text-slate-900">Espace Mécanicien Pro</h1>
              <p className="text-xs text-slate-500 font-medium">{mechanicName}</p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="text-xs font-bold text-slate-700 hover:text-slate-900 px-3.5 py-2 bg-white rounded-xl border border-slate-200 shadow-sm transition"
          >
            Déconnexion
          </button>
        </div>

        {/* Fundamental Rule Banner */}
        <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-black text-amber-900">RÈGLE FONDAMENTALE DE LA PLATEFORME</p>
            <p className="text-xs text-amber-800 mt-0.5 leading-relaxed font-medium">
              Aucun mécanicien ne peut exercer sans <strong>validation préalable obligatoire par l&apos;administrateur</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Main Status Display */}
      <div className="my-6 space-y-6">
        <div className={`p-6 ${activeConfig.bgColor} border ${activeConfig.borderColor} rounded-3xl shadow-yango text-center`}>
          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-4 shadow-sm">
            <IconComponent className={`w-8 h-8 ${activeConfig.color}`} />
          </div>

          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-sm">
            Statut actuel de votre dossier
          </span>

          <h2 className={`text-2xl font-black ${activeConfig.color} mt-3`}>
            {activeConfig.title}
          </h2>

          <p className="text-xs text-slate-600 max-w-md mx-auto mt-2 leading-relaxed font-medium">
            {activeConfig.description}
          </p>
        </div>

        {/* Feature Lock Check list */}
        <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-yango">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
            Statut des fonctionnalités professionnelles
          </h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-800 font-bold">Disponibilité sur la carte GPS</span>
              {activeConfig.canWork ? (
                <button
                  onClick={handleToggleAvailability}
                  className="flex items-center gap-1.5 text-xs font-bold text-emerald-700"
                >
                  {availability ? <ToggleRight className="w-6 h-6 text-emerald-600" /> : <ToggleLeft className="w-6 h-6 text-slate-400" />}
                  <span>{availability ? "En ligne" : "Hors ligne"}</span>
                </button>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                  <Lock className="w-3 h-3" /> Verrouillé avant validation
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-800 font-bold">Réception des demandes clients</span>
              {activeConfig.canWork ? (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Activé
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                  <Lock className="w-3 h-3" /> Verrouillé
                </span>
              )}
            </div>

            <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-800 font-bold">Établissement des devis &amp; Encaissement</span>
              {activeConfig.canWork ? (
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Activé
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                  <Lock className="w-3 h-3" /> Verrouillé
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Demo Simulator */}
        <div className="p-5 bg-white border border-slate-200 rounded-3xl shadow-yango">
          <p className="text-xs font-bold text-slate-800 mb-2">
            ⚙️ Simulateur des 6 statuts du Cahier des Charges (Test Démo) :
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {(Object.keys(statusConfigs) as VerificationStatus[]).map((statusKey) => (
              <button
                key={statusKey}
                onClick={() => setCurrentStatus(statusKey)}
                className={`text-xs px-3 py-2 rounded-xl border text-left font-bold transition ${
                  currentStatus === statusKey
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {statusConfigs[statusKey].title}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-slate-400 font-medium pt-3">
        ROVIA Platform • Conformité &amp; Sécurité des Interventions
      </div>
    </div>
  );
}
