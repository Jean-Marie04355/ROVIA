"use client";

import { useState, useEffect } from "react";
import { Wrench, Shield, Navigation, ChevronRight, Zap, CheckCircle2, Car, Bell } from "lucide-react";

interface IntroAnimationProps {
  onComplete: () => void;
}

export default function IntroAnimation({ onComplete }: IntroAnimationProps) {
  const [currentScene, setCurrentScene] = useState(1);
  const [progress, setProgress] = useState(0);

  // Scene timing: 4 scenes, approx 9 seconds total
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
    <div className="fixed inset-0 z-50 bg-[#0B131E] flex flex-col justify-between p-6 select-none overflow-hidden">
      {/* Top Bar with Brand & Skip Button */}
      <div className="flex items-center justify-between z-20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rovia-electric to-rovia-orange flex items-center justify-center shadow-lg shadow-rovia-electric/30">
            <Wrench className="w-4 h-4 text-white" />
          </div>
          <span className="text-xl font-black tracking-widest text-white">ROVIA</span>
        </div>

        <button
          onClick={onComplete}
          className="flex items-center gap-1.5 px-4 py-2 bg-rovia-card/80 hover:bg-rovia-border text-slate-300 hover:text-white rounded-full text-xs font-semibold backdrop-blur-md border border-rovia-border/60 transition shadow-sm"
        >
          <span>Passer l&apos;intro</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Cinematic Stage */}
      <div className="relative flex-1 flex items-center justify-center my-6">
        {/* Background glow effects */}
        <div className="absolute w-96 h-96 rounded-full bg-rovia-electric/10 blur-3xl pointer-events-none -top-10 -left-10" />
        <div className="absolute w-96 h-96 rounded-full bg-rovia-orange/10 blur-3xl pointer-events-none -bottom-10 -right-10" />

        {/* ================= SCENE 1: LA PANNE SUR LA ROUTE ================= */}
        {currentScene === 1 && (
          <div className="flex flex-col items-center text-center animate-fadeIn max-w-lg">
            {/* Cinematic Road & Car with Blinking Hazards */}
            <div className="relative w-80 h-48 bg-gradient-to-b from-slate-900 to-slate-950 rounded-2xl border border-slate-800 shadow-2xl flex items-center justify-center overflow-hidden">
              {/* Road markings */}
              <div className="absolute inset-x-0 bottom-8 h-10 bg-slate-900 border-t border-b border-slate-800">
                <div className="w-full h-full flex justify-around items-center opacity-40">
                  <div className="w-12 h-1 bg-amber-400/80 rounded" />
                  <div className="w-12 h-1 bg-amber-400/80 rounded" />
                  <div className="w-12 h-1 bg-amber-400/80 rounded" />
                </div>
              </div>

              {/* Immobilized Car */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="relative p-5 bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl border border-slate-700/80 shadow-xl">
                  <Car className="w-16 h-16 text-cyan-400" />
                  {/* Blinking Hazard Lights */}
                  <div className="absolute top-6 left-2 w-3 h-3 rounded-full bg-rovia-orange animate-ping shadow-lg shadow-rovia-orange/80" />
                  <div className="absolute top-6 right-2 w-3 h-3 rounded-full bg-rovia-orange animate-ping shadow-lg shadow-rovia-orange/80" />
                  {/* Smoke puff effect */}
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-slate-400/30 blur-sm animate-pulse" />
                </div>
              </div>

              {/* Subtle ambient fog */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent pointer-events-none" />
            </div>

            {/* Notification Alert */}
            <div className="mt-8 flex items-center gap-3 px-5 py-3 bg-rovia-card/90 border border-rovia-orange/40 rounded-xl shadow-lg glow-orange backdrop-blur-md">
              <span className="w-3 h-3 rounded-full bg-rovia-orange animate-ping" />
              <div className="text-left">
                <p className="text-xs text-rovia-orange font-semibold uppercase tracking-wider">Alerte Assistance</p>
                <p className="text-sm font-bold text-white">« Une panne ? Nous sommes là. »</p>
              </div>
            </div>

            <p className="text-xs text-slate-400 mt-4 max-w-sm">
              Localisation instantanée et assistance d&apos;urgence pour automobilistes en détresse.
            </p>
          </div>
        )}

        {/* ================= SCENE 2: RECHERCHE D'UN MÉCANICIEN ================= */}
        {currentScene === 2 && (
          <div className="flex flex-col items-center text-center animate-fadeIn max-w-lg">
            {/* 3D Radar GPS Map */}
            <div className="relative w-80 h-72 bg-gradient-to-b from-[#0F1C2E] to-[#0A1320] rounded-2xl border border-rovia-electric/40 shadow-2xl p-4 overflow-hidden glow-electric">
              {/* Radar Grid Circles */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-64 h-64 rounded-full border border-rovia-electric/20" />
                <div className="w-44 h-44 rounded-full border border-rovia-electric/30" />
                <div className="w-24 h-24 rounded-full border border-rovia-electric/40" />
                {/* Radar sweeping beam */}
                <div className="absolute w-64 h-64 rounded-full bg-gradient-to-tr from-transparent via-transparent to-rovia-electric/20 animate-radar-scan" />
              </div>

              {/* Center User Beacon */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-rovia-orange text-white flex items-center justify-center shadow-lg shadow-rovia-orange/50 animate-pulse">
                  <Car className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-rovia-orange bg-slate-900/90 px-1.5 py-0.5 rounded border border-rovia-orange/40 mt-1">Vous</span>
              </div>

              {/* Nearby Mechanics Appearing */}
              <div className="absolute top-8 left-12 flex flex-col items-center animate-bounce">
                <div className="w-8 h-8 rounded-full bg-rovia-electric text-white flex items-center justify-center shadow-md">
                  <Wrench className="w-4 h-4" />
                </div>
                <span className="text-[9px] text-cyan-300 bg-slate-900/90 px-1 rounded">Ali (4.9★)</span>
              </div>

              <div className="absolute bottom-10 right-10 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-rovia-electric text-white flex items-center justify-center shadow-md">
                  <Wrench className="w-4 h-4" />
                </div>
                <span className="text-[9px] text-cyan-300 bg-slate-900/90 px-1 rounded">Mamadou (4.8★)</span>
              </div>

              <div className="absolute top-14 right-14 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-rovia-electric text-white flex items-center justify-center shadow-md">
                  <Wrench className="w-4 h-4" />
                </div>
                <span className="text-[9px] text-cyan-300 bg-slate-900/90 px-1 rounded">Serge (5.0★)</span>
              </div>
            </div>

            {/* Notification Badge */}
            <div className="mt-6 flex items-center gap-3 px-5 py-3 bg-rovia-card/90 border border-rovia-electric/40 rounded-xl shadow-lg glow-electric backdrop-blur-md">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div className="text-left">
                <p className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">Mise en relation confirmée</p>
                <p className="text-sm font-bold text-white">« Votre mécanicien a accepté votre demande. »</p>
              </div>
            </div>
          </div>
        )}

        {/* ================= SCENE 3: SUIVI EN TEMPS RÉEL ================= */}
        {currentScene === 3 && (
          <div className="flex flex-col items-center text-center animate-fadeIn max-w-lg">
            {/* GPS Dynamic Route Navigation */}
            <div className="relative w-80 h-72 bg-[#0E1A2B] rounded-2xl border border-slate-700 shadow-2xl p-4 overflow-hidden">
              {/* Simulated GPS Map Route */}
              <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
                {/* Background grid */}
                <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
                </pattern>
                <rect width="100%" height="100%" fill="url(#grid)" />
                {/* Glowing Navigation Route Line */}
                <path
                  d="M 50 230 C 120 210, 140 120, 220 80"
                  fill="none"
                  stroke="#247BCE"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 50 230 C 120 210, 140 120, 220 80"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                  className="animate-pulse"
                />
              </svg>

              {/* Destination Point (Client) */}
              <div className="absolute top-12 right-12 flex flex-col items-center">
                <div className="w-7 h-7 rounded-full bg-rovia-orange text-white flex items-center justify-center shadow-lg">
                  <Car className="w-3.5 h-3.5" />
                </div>
                <span className="text-[10px] text-white font-medium bg-slate-900/90 px-1.5 py-0.5 rounded mt-1">Votre position</span>
              </div>

              {/* Moving Mechanic Beacon */}
              <div className="absolute bottom-14 left-10 flex flex-col items-center animate-float">
                <div className="w-9 h-9 rounded-full bg-rovia-electric text-white flex items-center justify-center shadow-lg shadow-rovia-electric/60 border-2 border-white">
                  <Navigation className="w-4 h-4 rotate-45" />
                </div>
                <span className="text-[10px] text-white font-semibold bg-rovia-card px-2 py-0.5 rounded border border-rovia-border mt-1">
                  Mamadou (En route)
                </span>
              </div>

              {/* Live ETA Pill */}
              <div className="absolute top-4 left-4 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-rovia-orange" />
                <span className="text-xs font-semibold text-slate-200">Arrivée estimée : <strong className="text-rovia-orange">4 min (1.4 km)</strong></span>
              </div>
            </div>

            {/* Notification Badge */}
            <div className="mt-6 flex items-center gap-3 px-5 py-3 bg-rovia-card/90 border border-rovia-electric/40 rounded-xl shadow-lg glow-electric backdrop-blur-md">
              <Bell className="w-5 h-5 text-cyan-400 flex-shrink-0 animate-bounce" />
              <div className="text-left">
                <p className="text-xs text-cyan-400 font-semibold uppercase tracking-wider">Suivi GPS actif</p>
                <p className="text-sm font-bold text-white">« Votre mécanicien arrive ! »</p>
              </div>
            </div>
          </div>
        )}

        {/* ================= SCENE 4: APPARITION DE LA MARQUE ================= */}
        {currentScene === 4 && (
          <div className="flex flex-col items-center text-center animate-fadeIn max-w-lg">
            {/* ROVIA Brand Reveal Emblem */}
            <div className="relative mb-6">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-rovia-electric via-sky-500 to-rovia-orange p-1 shadow-2xl glow-electric">
                <div className="w-full h-full bg-[#101B2A] rounded-[22px] flex items-center justify-center">
                  <Wrench className="w-12 h-12 text-rovia-orange" />
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-rovia-electric flex items-center justify-center text-white border-2 border-[#101B2A] shadow-md">
                <Shield className="w-4 h-4" />
              </div>
            </div>

            <h1 className="text-4xl font-black tracking-wider text-white">
              ROVIA
            </h1>
            <p className="text-base font-semibold text-rovia-orange mt-2 tracking-wide">
              « La mécanique, en toute confiance. »
            </p>
            <p className="text-xs text-slate-400 mt-4 max-w-sm leading-relaxed">
              La première plateforme de dépannage mécanique d&apos;urgence à la demande avec professionnels certifiés et suivi en temps réel.
            </p>

            <button
              onClick={onComplete}
              className="mt-6 px-6 py-2.5 bg-gradient-to-r from-rovia-electric to-sky-500 hover:from-sky-500 hover:to-rovia-electric text-white text-sm font-bold rounded-xl shadow-lg shadow-rovia-electric/40 transition transform active:scale-95"
            >
              Découvrir la plateforme
            </button>
          </div>
        )}
      </div>

      {/* Bottom Scene Indicators & Progress Bar */}
      <div className="flex flex-col gap-3 z-20">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{currentScene === 1 ? "1. La panne" : currentScene === 2 ? "2. Recherche mécanicien" : currentScene === 3 ? "3. Suivi GPS" : "4. Bienvenue sur ROVIA"}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        
        {/* Progress Line */}
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-rovia-electric to-rovia-orange transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Scene Dots */}
        <div className="flex justify-center gap-2 pt-1">
          {[1, 2, 3, 4].map((s) => (
            <button
              key={s}
              onClick={() => {
                setCurrentScene(s);
                setProgress((s - 1) * 25);
              }}
              className={`h-1.5 rounded-full transition-all ${
                currentScene === s ? "w-6 bg-rovia-orange" : "w-1.5 bg-slate-700"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
