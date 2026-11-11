"use client";

import { useState, useEffect } from "react";
import { Wrench, Shield, Navigation, ChevronRight, Zap, CheckCircle2, Car, Bell } from "lucide-react";

interface IntroAnimationProps {
  onComplete: () => void;
}

export default function IntroAnimation({ onComplete }: IntroAnimationProps) {
  const [currentScene, setCurrentScene] = useState(1);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          onComplete();
          return 100;
        }
        const next = prev + 1.1; // ~9s total
        if (next < 25) setCurrentScene(1);
        else if (next < 50) setCurrentScene(2);
        else if (next < 75) setCurrentScene(3);
        else setCurrentScene(4);
        return next;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col justify-between p-6 select-none overflow-hidden">
      {/* Top Bar with Brand & Skip Button */}
      <div className="flex items-center justify-between z-20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-rose-600 flex items-center justify-center shadow-md">
            <Wrench className="w-4 h-4 text-white" />
          </div>
          <span className="text-xl font-black tracking-wider text-slate-900">ROVIA</span>
        </div>

        <button
          onClick={onComplete}
          className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-full text-xs font-bold border border-slate-200 shadow-sm transition active:scale-95"
        >
          <span>Passer l&apos;intro</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Cinematic Stage */}
      <div className="relative flex-1 flex items-center justify-center my-6">
        
        {/* ================= SCENE 1: LA PANNE SUR LA ROUTE ================= */}
        {currentScene === 1 && (
          <div className="flex flex-col items-center text-center max-w-lg">
            {/* Visual: Car on Road */}
            <div className="relative w-80 h-52 bg-white rounded-3xl border border-slate-200/80 shadow-yango flex items-center justify-center overflow-hidden">
              {/* Road markings */}
              <div className="absolute inset-x-0 bottom-6 h-12 bg-slate-900 flex items-center justify-around">
                <div className="w-10 h-1.5 bg-amber-400 rounded" />
                <div className="w-10 h-1.5 bg-amber-400 rounded" />
                <div className="w-10 h-1.5 bg-amber-400 rounded" />
              </div>

              {/* Immobilized Car with Hazard lights */}
              <div className="relative z-10 flex flex-col items-center -translate-y-4">
                <div className="relative p-5 bg-slate-100 rounded-3xl border border-slate-200 shadow-md">
                  <Car className="w-16 h-16 text-slate-900" />
                  {/* Blinking Hazard Lights */}
                  <div className="absolute top-7 left-2 w-3.5 h-3.5 rounded-full bg-rose-500 animate-ping" />
                  <div className="absolute top-7 right-2 w-3.5 h-3.5 rounded-full bg-rose-500 animate-ping" />
                </div>
              </div>
            </div>

            {/* Notification Badge */}
            <div className="mt-8 flex items-center gap-3 px-5 py-3.5 bg-white border border-rose-200 rounded-2xl shadow-yango">
              <span className="w-3 h-3 rounded-full bg-rose-600 animate-ping" />
              <div className="text-left">
                <p className="text-[10px] text-rose-600 font-black uppercase tracking-wider">Assistance Immédiate</p>
                <p className="text-sm font-black text-slate-900">« Une panne ? Nous sommes là. »</p>
              </div>
            </div>

            <p className="text-xs text-slate-500 mt-3 font-medium">
              Géolocalisation automatique et dépannage d&apos;urgence à la demande.
            </p>
          </div>
        )}

        {/* ================= SCENE 2: RECHERCHE D'UN MÉCANICIEN ================= */}
        {currentScene === 2 && (
          <div className="flex flex-col items-center text-center max-w-lg">
            {/* 3D Radar Light Map */}
            <div className="relative w-80 h-72 bg-white rounded-3xl border border-slate-200 shadow-yango p-4 overflow-hidden flex items-center justify-center">
              {/* Radar Rings */}
              <div className="absolute w-60 h-60 rounded-full border border-rose-200" />
              <div className="absolute w-40 h-40 rounded-full border border-rose-300" />
              <div className="absolute w-20 h-20 rounded-full border border-rose-400" />

              {/* User Center Pin */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg animate-pulse">
                  <Car className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black text-slate-900 bg-white px-2 py-0.5 rounded-full border border-slate-200 shadow-sm mt-1">Vous</span>
              </div>

              {/* Nearby Mechanics Pins */}
              <div className="absolute top-8 left-12 flex flex-col items-center animate-bounce">
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md">
                  <Wrench className="w-4 h-4 text-rose-500" />
                </div>
                <span className="text-[9px] font-bold text-slate-700 bg-white px-1.5 py-0.5 rounded shadow border border-slate-200 mt-0.5">Ali (4.9★)</span>
              </div>

              <div className="absolute bottom-10 right-10 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md">
                  <Wrench className="w-4 h-4 text-amber-500" />
                </div>
                <span className="text-[9px] font-bold text-slate-700 bg-white px-1.5 py-0.5 rounded shadow border border-slate-200 mt-0.5">Mamadou (5.0★)</span>
              </div>
            </div>

            {/* Notification Badge */}
            <div className="mt-6 flex items-center gap-3 px-5 py-3.5 bg-white border border-emerald-200 rounded-2xl shadow-yango">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <div className="text-left">
                <p className="text-[10px] text-emerald-600 font-black uppercase tracking-wider">Mise en relation confirmée</p>
                <p className="text-sm font-black text-slate-900">« Votre mécanicien a accepté votre demande. »</p>
              </div>
            </div>
          </div>
        )}

        {/* ================= SCENE 3: SUIVI EN TEMPS RÉEL ================= */}
        {currentScene === 3 && (
          <div className="flex flex-col items-center text-center max-w-lg">
            {/* GPS Vector Tracking Map */}
            <div className="relative w-80 h-72 bg-white rounded-3xl border border-slate-200 shadow-yango p-4 overflow-hidden">
              <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
                {/* Street Route */}
                <path
                  d="M 60 220 C 120 180, 160 140, 220 80"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 60 220 C 120 180, 160 140, 220 80"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>

              {/* Destination Point (Client) */}
              <div className="absolute top-12 right-12 flex flex-col items-center">
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md">
                  <Car className="w-3.5 h-3.5" />
                </div>
                <span className="text-[9px] font-bold text-slate-700 bg-white px-1.5 rounded border border-slate-200 mt-1">Votre position</span>
              </div>

              {/* Moving Mechanic Beacon */}
              <div className="absolute bottom-12 left-10 flex flex-col items-center animate-float">
                <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-yango border-2 border-white">
                  <Navigation className="w-5 h-5 -rotate-45" />
                </div>
                <span className="text-[10px] font-bold text-slate-900 bg-white px-2 py-0.5 rounded-full border border-slate-200 shadow-sm mt-1">
                  Mamadou (En route)
                </span>
              </div>

              {/* Live ETA Pill */}
              <div className="absolute top-4 left-4 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-md flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-bold">Arrivée : <strong className="text-amber-400">3 min (900 m)</strong></span>
              </div>
            </div>

            {/* Notification Badge */}
            <div className="mt-6 flex items-center gap-3 px-5 py-3.5 bg-white border border-blue-200 rounded-2xl shadow-yango">
              <Bell className="w-5 h-5 text-blue-600 flex-shrink-0 animate-bounce" />
              <div className="text-left">
                <p className="text-[10px] text-blue-600 font-black uppercase tracking-wider">Suivi GPS en direct</p>
                <p className="text-sm font-black text-slate-900">« Votre mécanicien arrive ! »</p>
              </div>
            </div>
          </div>
        )}

        {/* ================= SCENE 4: APPARITION DE LA MARQUE ================= */}
        {currentScene === 4 && (
          <div className="flex flex-col items-center text-center max-w-lg">
            {/* ROVIA Brand Reveal Emblem */}
            <div className="relative mb-6">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-rose-600 via-rose-500 to-orange-500 p-1 shadow-yango-elevated">
                <div className="w-full h-full bg-white rounded-[22px] flex items-center justify-center">
                  <Wrench className="w-12 h-12 text-rose-600" />
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-slate-900 flex items-center justify-center text-white border-2 border-white shadow-md">
                <Shield className="w-4 h-4 text-emerald-400" />
              </div>
            </div>

            <h1 className="text-4xl font-black tracking-tight text-slate-900">
              ROVIA
            </h1>
            <p className="text-base font-bold text-rose-600 mt-2">
              « La mécanique, en toute confiance. »
            </p>
            <p className="text-xs text-slate-500 mt-3 max-w-sm leading-relaxed font-medium">
              La première application de dépannage mécanique d&apos;urgence avec mécaniciens certifiés et devis transparent garanti.
            </p>

            <button
              onClick={onComplete}
              className="mt-6 px-8 py-3.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-black rounded-2xl shadow-yango-elevated transition transform active:scale-95"
            >
              Accéder à l&apos;application
            </button>
          </div>
        )}
      </div>

      {/* Bottom Scene Indicators & Progress Bar */}
      <div className="flex flex-col gap-3 z-20">
        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-rose-600 transition-all duration-100 ease-linear rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex justify-center gap-2 pt-1">
          {[1, 2, 3, 4].map((s) => (
            <button
              key={s}
              onClick={() => {
                setCurrentScene(s);
                setProgress((s - 1) * 25);
              }}
              className={`h-1.5 rounded-full transition-all ${
                currentScene === s ? "w-6 bg-rose-600" : "w-1.5 bg-slate-300"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
