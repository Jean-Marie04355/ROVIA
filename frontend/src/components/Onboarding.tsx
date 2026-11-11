"use client";

import { useState } from "react";
import { Wrench, ShieldCheck, MapPin, Navigation, ChevronRight, ChevronLeft, ArrowRight, Play } from "lucide-react";

interface OnboardingProps {
  onComplete: () => void;
  onReplayIntro: () => void;
}

export default function Onboarding({ onComplete, onReplayIntro }: OnboardingProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: "Votre panne, notre priorité.",
      description: "Trouvez rapidement un mécanicien qualifié, où que vous soyez.",
      badge: "Assistance Immédiate 24/7",
      color: "from-sky-500 to-rovia-electric",
      iconBg: "bg-rovia-electric/20 text-cyan-400 border-rovia-electric/40",
      renderIllustration: () => (
        <div className="relative w-64 h-56 bg-slate-900/90 rounded-2xl border border-slate-800 p-4 flex flex-col items-center justify-center overflow-hidden shadow-2xl">
          <div className="w-20 h-20 rounded-full bg-rovia-electric/20 border border-rovia-electric/40 flex items-center justify-center animate-pulse">
            <MapPin className="w-10 h-10 text-cyan-400" />
          </div>
          <div className="mt-4 flex items-center gap-2 px-3 py-1.5 bg-slate-950 rounded-full border border-slate-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-xs text-slate-300 font-medium">Panne détectée : Abidjan / Cocody</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">Mise en relation automatique en &lt; 2 minutes</div>
        </div>
      ),
    },
    {
      title: "Les bons mécaniciens, près de vous.",
      description: "Choisissez un professionnel selon sa spécialité, sa proximité et ses évaluations.",
      badge: "Professionnels Certifiés & Validés",
      color: "from-rovia-electric to-indigo-500",
      iconBg: "bg-indigo-500/20 text-indigo-400 border-indigo-500/40",
      renderIllustration: () => (
        <div className="relative w-64 h-56 bg-slate-900/90 rounded-2xl border border-slate-800 p-4 flex flex-col items-center justify-center shadow-2xl">
          {/* Mechanic Card Preview */}
          <div className="w-full bg-[#162338] border border-rovia-border p-3 rounded-xl shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rovia-electric to-rovia-orange flex items-center justify-center text-white font-bold text-sm">
                MK
              </div>
              <div className="flex-1 text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white">Mamadou Koné</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <p className="text-[10px] text-slate-400">Électricité auto &amp; Diagnostic valise</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
              <span className="text-amber-400 font-bold">★ 4.9 (128 avis)</span>
              <span className="text-cyan-400 font-medium">À 1.2 km</span>
              <span className="text-emerald-400 font-semibold bg-emerald-500/10 px-1.5 py-0.5 rounded">Vérifié Admin</span>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">Moteur</span>
            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">Freinage</span>
            <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-slate-700">Pneumatique</span>
          </div>
        </div>
      ),
    },
    {
      title: "Gardez le contrôle.",
      description: "Suivez votre mécanicien en temps réel et connaissez son heure d'arrivée.",
      badge: "Transparence Totale & Devis Clairs",
      color: "from-rovia-orange to-amber-500",
      iconBg: "bg-rovia-orange/20 text-rovia-orange border-rovia-orange/40",
      renderIllustration: () => (
        <div className="relative w-64 h-56 bg-slate-900/90 rounded-2xl border border-slate-800 p-4 flex flex-col items-center justify-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-rovia-orange to-amber-400 flex items-center justify-center text-white shadow-lg shadow-rovia-orange/30">
            <Navigation className="w-7 h-7" />
          </div>
          <div className="mt-4 text-center">
            <span className="text-xs font-bold text-white block">Suivi GPS en temps réel</span>
            <span className="text-[11px] text-rovia-orange font-semibold">Devis détaillé préalable obligatoire</span>
          </div>
          <div className="mt-3 w-full bg-slate-950 p-2 rounded-lg border border-slate-800 flex justify-between text-[11px]">
            <span className="text-slate-400">Paiement sécurisé :</span>
            <span className="text-emerald-400 font-bold">Mobile Money &amp; CB</span>
          </div>
        </div>
      ),
    },
  ];

  const current = slides[currentSlide];

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B131E] flex flex-col justify-between p-6 select-none max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-rovia-electric to-rovia-orange flex items-center justify-center">
            <Wrench className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-lg font-black tracking-widest text-white">ROVIA</span>
        </div>

        <button
          onClick={onReplayIntro}
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 transition"
        >
          <Play className="w-3 h-3" />
          <span>Revoir l&apos;intro</span>
        </button>
      </div>

      {/* Slide Illustration & Content */}
      <div className="flex flex-col items-center text-center my-auto py-6">
        {/* Badge */}
        <span className="text-[11px] font-semibold tracking-wider uppercase text-cyan-400 bg-rovia-electric/10 px-3 py-1 rounded-full border border-rovia-electric/20 mb-6">
          {current.badge}
        </span>

        {/* Dynamic Illustration */}
        <div className="mb-8">{current.renderIllustration()}</div>

        {/* Title */}
        <h2 className="text-2xl font-black text-white leading-snug tracking-tight">
          {current.title}
        </h2>

        {/* Description */}
        <p className="text-sm text-slate-400 mt-3 max-w-xs leading-relaxed">
          {current.description}
        </p>
      </div>

      {/* Footer Navigation */}
      <div className="pb-4">
        {/* Dots Indicators */}
        <div className="flex justify-center items-center gap-2 mb-6">
          {slides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                currentSlide === idx ? "w-8 bg-rovia-orange" : "w-2 bg-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3">
          {currentSlide > 0 && (
            <button
              onClick={handlePrev}
              className="p-3.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={handleNext}
            className="flex-1 py-3.5 px-6 bg-gradient-to-r from-rovia-electric to-sky-500 hover:from-sky-500 hover:to-rovia-electric text-white font-bold text-sm rounded-xl shadow-lg shadow-rovia-electric/30 flex items-center justify-center gap-2 transition transform active:scale-98"
          >
            <span>{currentSlide === slides.length - 1 ? "Commencer" : "Suivant"}</span>
            {currentSlide === slides.length - 1 ? (
              <ArrowRight className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
