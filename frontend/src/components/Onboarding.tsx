"use client";

import { useState } from "react";
import { Wrench, ShieldCheck, MapPin, Navigation, ChevronRight, ChevronLeft, ArrowRight, Play, CheckCircle2 } from "lucide-react";

interface OnboardingProps {
  onComplete: () => void;
  onReplayIntro: () => void;
}

export default function Onboarding({ onComplete, onReplayIntro }: OnboardingProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: "Votre panne, notre priorité.",
      description: "Trouvez rapidement un mécanicien qualifié à proximité, où que vous soyez.",
      badge: "Assistance Immédiate 24/7",
      renderIllustration: () => (
        <div className="relative w-72 h-60 bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col items-center justify-center shadow-yango overflow-hidden">
          <div className="w-20 h-20 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center animate-pulse">
            <MapPin className="w-10 h-10 text-rose-600" />
          </div>
          <div className="mt-4 flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs text-slate-800 font-bold">Panne détectée : Abidjan / Cocody</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-400 font-medium">Mise en relation en temps réel (&lt; 2 min)</div>
        </div>
      ),
    },
    {
      title: "Des professionnels vérifiés.",
      description: "Choisissez un artisan selon sa spécialité, sa proximité et ses évaluations réelles.",
      badge: "Validation Administrative Obligatoire",
      renderIllustration: () => (
        <div className="relative w-72 h-60 bg-white rounded-3xl border border-slate-200/80 p-4 flex flex-col items-center justify-center shadow-yango">
          {/* Driver style card */}
          <div className="w-full bg-slate-50 border border-slate-200 p-3.5 rounded-2xl shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow">
                MK
              </div>
              <div className="flex-1 text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">Mamadou Koné</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-[10px] text-slate-500">Atelier Koné • Diagnostic valise &amp; Moteur</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-200 text-[11px]">
              <span className="text-amber-500 font-bold">★ 4.9 (142 avis)</span>
              <span className="text-blue-600 font-bold">À 1.2 km</span>
              <span className="text-emerald-700 font-semibold bg-emerald-100 px-2 py-0.5 rounded-full text-[10px]">Agréé</span>
            </div>
          </div>
          <div className="mt-3 flex gap-1.5">
            <span className="text-[10px] bg-white text-slate-700 px-2.5 py-1 rounded-full border border-slate-200 font-semibold">Moteur</span>
            <span className="text-[10px] bg-white text-slate-700 px-2.5 py-1 rounded-full border border-slate-200 font-semibold">Batterie</span>
            <span className="text-[10px] bg-white text-slate-700 px-2.5 py-1 rounded-full border border-slate-200 font-semibold">Freinage</span>
          </div>
        </div>
      ),
    },
    {
      title: "Suivez son arrivée en direct.",
      description: "Gardez le contrôle : visualisez son itinéraire GPS en direct avec heure d'arrivée et devis clair.",
      badge: "Transparence & Sérénité",
      renderIllustration: () => (
        <div className="relative w-72 h-60 bg-white rounded-3xl border border-slate-200/80 p-5 flex flex-col items-center justify-center shadow-yango">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-600 to-rose-500 flex items-center justify-center text-white shadow-lg">
            <Navigation className="w-8 h-8 -rotate-45" />
          </div>
          <div className="mt-4 text-center">
            <span className="text-xs font-black text-slate-900 block">Arrivée estimée : 3 min</span>
            <span className="text-[11px] text-rose-600 font-bold">Devis obligatoire avant réparation</span>
          </div>
          <div className="mt-3 w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex justify-between text-[11px]">
            <span className="text-slate-500 font-medium">Paiement sécurisé :</span>
            <span className="text-emerald-700 font-bold">Wave, OM &amp; CB</span>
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-rose-600 flex items-center justify-center shadow-md">
            <Wrench className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-black tracking-wider text-slate-900">ROVIA</span>
        </div>

        <button
          onClick={onReplayIntro}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-bold transition bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm"
        >
          <Play className="w-3 h-3 text-rose-600" />
          <span>Revoir l&apos;intro</span>
        </button>
      </div>

      {/* Slide Illustration & Content */}
      <div className="flex flex-col items-center text-center my-auto py-6">
        <span className="text-[11px] font-bold tracking-wider uppercase text-rose-600 bg-rose-50 px-3.5 py-1 rounded-full border border-rose-200 mb-6">
          {current.badge}
        </span>

        <div className="mb-6">{current.renderIllustration()}</div>

        <h2 className="text-2xl font-black text-slate-900 leading-tight">
          {current.title}
        </h2>

        <p className="text-xs text-slate-500 mt-2.5 max-w-xs leading-relaxed font-medium">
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
                currentSlide === idx ? "w-8 bg-rose-600" : "w-2 bg-slate-300"
              }`}
            />
          ))}
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3">
          {currentSlide > 0 && (
            <button
              onClick={handlePrev}
              className="p-3.5 bg-white hover:bg-slate-100 text-slate-700 rounded-2xl border border-slate-200 shadow-sm transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={handleNext}
            className="flex-1 py-4 px-6 bg-rose-600 hover:bg-rose-700 text-white font-black text-sm rounded-2xl shadow-yango-elevated flex items-center justify-center gap-2 transition active:scale-98"
          >
            <span>{currentSlide === slides.length - 1 ? "Commencer" : "Continuer"}</span>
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
