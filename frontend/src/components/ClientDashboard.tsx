"use client";

import { useState } from "react";
import { User, MapPin, Wrench, AlertCircle, Navigation, CheckCircle2, ShieldCheck, DollarSign, Star, Car, Bell } from "lucide-react";

interface ClientDashboardProps {
  clientName: string;
  onLogout: () => void;
}

export default function ClientDashboard({ clientName, onLogout }: ClientDashboardProps) {
  const [breakdownType, setBreakdownType] = useState("Batterie à plat");
  const [vehicle, setVehicle] = useState("Toyota Yaris (CI-4829-AB)");
  const [address, setAddress] = useState("Boulevard de France, Cocody, Abidjan");
  const [isSearching, setIsSearching] = useState(false);
  const [interventionState, setInterventionState] = useState<"IDLE" | "SEARCHING" | "ACCEPTED" | "QUOTATION" | "COMPLETED">("IDLE");
  const [activeQuotation, setActiveQuotation] = useState<{ diagnostic: number; repair: number; total: number } | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewSent, setReviewSent] = useState(false);

  const breakdownTypes = [
    { label: "Batterie à plat", icon: "⚡" },
    { label: "Pneu crevé", icon: "🛞" },
    { label: "Panne Moteur", icon: "⚙️" },
    { label: "Freinage / Suspension", icon: "🛑" },
    { label: "Surchauffe liquide", icon: "🌡️" },
    { label: "Dépannage / Remorquage", icon: "🛟" },
  ];

  const handleSendBreakdownRequest = () => {
    setIsSearching(true);
    setInterventionState("SEARCHING");

    // Simulate mechanic discovery and acceptance
    setTimeout(() => {
      setIsSearching(false);
      setInterventionState("ACCEPTED");
    }, 2500);
  };

  const handleSimulateQuotationReceived = () => {
    setActiveQuotation({
      diagnostic: 5000,
      repair: 15000,
      total: 20000,
    });
    setInterventionState("QUOTATION");
  };

  const handleAcceptQuotation = () => {
    setInterventionState("COMPLETED");
  };

  return (
    <div className="min-h-screen bg-[#0B131E] p-6 max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-6 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Espace Client ROVIA</h1>
            <p className="text-xs text-slate-400">Bienvenue, <strong className="text-slate-200">{clientName}</strong></p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="text-xs text-slate-400 hover:text-white px-3.5 py-2 bg-slate-900 rounded-lg border border-slate-800 transition"
        >
          Déconnexion
        </button>
      </div>

      {/* Main Flow */}
      {interventionState === "IDLE" && (
        <div className="mt-6 space-y-6">
          <div className="p-6 bg-rovia-card border border-rovia-border rounded-2xl shadow-xl">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-3 h-3 rounded-full bg-rovia-orange animate-pulse" />
              <h2 className="text-lg font-bold text-white">Signaler une panne d&apos;urgence</h2>
            </div>

            {/* Vehicle Selection */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Votre véhicule enregistré</label>
              <div className="relative">
                <input
                  type="text"
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <Car className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>

            {/* Location */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Localisation de la panne (GPS)</label>
              <div className="relative">
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
                />
                <MapPin className="w-4 h-4 text-cyan-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Type of Breakdown */}
            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-300 mb-2">Nature du problème</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {breakdownTypes.map((type) => (
                  <button
                    key={type.label}
                    onClick={() => setBreakdownType(type.label)}
                    className={`p-3 rounded-xl border text-left text-xs font-medium transition ${
                      breakdownType === type.label
                        ? "bg-cyan-500/15 border-cyan-500 text-cyan-300 font-bold"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    <span className="text-base mr-1.5">{type.icon}</span>
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleSendBreakdownRequest}
              className="w-full py-3.5 bg-gradient-to-r from-rovia-orange to-amber-500 hover:from-amber-500 hover:to-rovia-orange text-slate-950 font-black text-sm rounded-xl shadow-lg shadow-rovia-orange/30 transition flex items-center justify-center gap-2"
            >
              <Wrench className="w-5 h-5" />
              <span>Lancer la recherche de mécanicien certifié</span>
            </button>
          </div>
        </div>
      )}

      {/* STATE: SEARCHING */}
      {interventionState === "SEARCHING" && (
        <div className="mt-12 text-center p-8 bg-rovia-card border border-rovia-border rounded-2xl max-w-md mx-auto">
          <div className="w-20 h-20 rounded-full bg-cyan-500/10 border border-cyan-500/40 flex items-center justify-center mx-auto mb-4 animate-spin">
            <Navigation className="w-8 h-8 text-cyan-400" />
          </div>
          <h2 className="text-lg font-bold text-white">Recherche des mécaniciens proches...</h2>
          <p className="text-xs text-slate-400 mt-2">
            Analyse des mécaniciens certifiés et validés par l&apos;administrateur dans un rayon de 5 km.
          </p>
        </div>
      )}

      {/* STATE: ACCEPTED & GPS LIVE TRACKING */}
      {interventionState === "ACCEPTED" && (
        <div className="mt-6 space-y-6">
          <div className="p-6 bg-rovia-card border border-emerald-500/40 rounded-2xl shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                <h2 className="text-base font-bold text-white">Intervention acceptée !</h2>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                Mécanicien en route
              </span>
            </div>

            {/* Mechanic Info Card */}
            <div className="mt-4 p-4 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-rovia-electric to-rovia-orange flex items-center justify-center text-white font-bold">
                  MK
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-white">Mamadou Koné</p>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="text-xs text-slate-400">Atelier Koné Dépannage Pro (★ 4.9)</p>
                  <p className="text-[11px] text-cyan-400 mt-0.5">📞 +225 07 12 34 56 78</p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs text-slate-400">Arrivée estimée</p>
                <p className="text-lg font-black text-rovia-orange">3 minutes</p>
                <span className="text-[10px] text-slate-500">Distance : 1.1 km</span>
              </div>
            </div>

            {/* Action to trigger simulated quote */}
            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSimulateQuotationReceived}
                className="px-4 py-2 bg-rovia-electric hover:bg-sky-500 text-white text-xs font-bold rounded-lg transition"
              >
                Simuler l&apos;arrivée &amp; réception du devis
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STATE: QUOTATION VALIDATION */}
      {interventionState === "QUOTATION" && activeQuotation && (
        <div className="mt-6 p-6 bg-rovia-card border border-rovia-orange/40 rounded-2xl shadow-xl max-w-lg mx-auto">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign className="w-5 h-5 text-rovia-orange" />
            <h2 className="text-lg font-bold text-white">Devis établi par le mécanicien</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Conformément à la charte ROVIA, aucun travail ne peut débuter sans votre accord préalable sur le devis.
          </p>

          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Diagnostic sur place :</span>
              <span>{activeQuotation.diagnostic.toLocaleString()} FCFA</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Main d&apos;œuvre &amp; Réparation :</span>
              <span>{activeQuotation.repair.toLocaleString()} FCFA</span>
            </div>
            <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-sm text-white">
              <span>Total à régler :</span>
              <span className="text-rovia-orange">{activeQuotation.total.toLocaleString()} FCFA</span>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setInterventionState("ACCEPTED")}
              className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 text-xs font-semibold rounded-xl border border-slate-800 transition"
            >
              Refuser le devis
            </button>
            <button
              onClick={handleAcceptQuotation}
              className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition"
            >
              Valider &amp; Payer en ligne
            </button>
          </div>
        </div>
      )}

      {/* STATE: COMPLETED & REVIEW */}
      {interventionState === "COMPLETED" && (
        <div className="mt-6 p-6 bg-rovia-card border border-slate-800 rounded-2xl text-center max-w-md mx-auto">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-white">Intervention terminée avec succès !</h2>
          <p className="text-xs text-slate-400 mt-1">
            Votre paiement de 20 000 FCFA a été validé. La commission plateforme de 15% a été traitée.
          </p>

          {/* Review Box */}
          {!reviewSent ? (
            <div className="mt-6 p-4 bg-slate-950 rounded-xl border border-slate-800">
              <p className="text-xs font-bold text-slate-300 mb-2">Évaluez la prestation de Mamadou Koné</p>
              <div className="flex justify-center gap-2 mb-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    onClick={() => setRating(s)}
                    className={`text-xl ${s <= rating ? "text-amber-400" : "text-slate-700"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <button
                onClick={() => setReviewSent(true)}
                className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold rounded-lg transition"
              >
                Envoyer mon avis (5★)
              </button>
            </div>
          ) : (
            <div className="mt-4 text-xs text-emerald-400 font-semibold">
              ✓ Merci pour votre évaluation !
            </div>
          )}

          <button
            onClick={() => {
              setInterventionState("IDLE");
              setReviewSent(false);
            }}
            className="mt-6 text-xs text-cyan-400 hover:underline"
          >
            Retour à l&apos;accueil des dépannages
          </button>
        </div>
      )}
    </div>
  );
}
