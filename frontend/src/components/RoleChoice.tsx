"use client";

import { Wrench, User, ShieldCheck, ChevronRight, LogIn } from "lucide-react";

interface RoleChoiceProps {
  onSelectClient: () => void;
  onSelectMechanic: () => void;
  onGoToLogin: () => void;
}

export default function RoleChoice({
  onSelectClient,
  onSelectMechanic,
  onGoToLogin,
}: RoleChoiceProps) {
  return (
    <div className="min-h-screen bg-[#0B131E] flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Header with ROVIA branding */}
      <div className="text-center pt-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-rovia-electric to-rovia-orange p-0.5 shadow-xl shadow-rovia-electric/25 mb-3">
          <div className="w-full h-full bg-[#101B2A] rounded-[14px] flex items-center justify-center">
            <Wrench className="w-7 h-7 text-rovia-orange" />
          </div>
        </div>

        <h1 className="text-2xl font-black text-white tracking-wide">
          Bienvenue sur <span className="bg-gradient-to-r from-sky-400 to-rovia-orange bg-clip-text text-transparent">ROVIA</span>
        </h1>
        <p className="text-sm text-slate-400 mt-1.5">
          Comment souhaitez-vous utiliser notre plateforme ?
        </p>
      </div>

      {/* Two Role Selection Cards */}
      <div className="space-y-4 my-auto py-6">
        {/* CARTE CLIENT */}
        <div
          onClick={onSelectClient}
          className="group relative p-6 bg-gradient-to-b from-rovia-card to-[#101B2A] border border-rovia-border hover:border-cyan-500/80 rounded-2xl shadow-xl transition-all duration-300 cursor-pointer hover:shadow-cyan-500/10 hover:-translate-y-0.5"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform flex-shrink-0">
              <User className="w-6 h-6" />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors">
                  Je suis un client
                </h3>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                J&apos;ai besoin d&apos;un mécanicien pour une panne ou un dépannage rapide sur la route.
              </p>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectClient();
                }}
                className="mt-4 w-full py-2.5 px-4 bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 text-xs font-bold rounded-xl border border-cyan-500/30 transition-all flex items-center justify-center gap-1.5"
              >
                <span>Créer un compte client</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* CARTE MÉCANICIEN */}
        <div
          onClick={onSelectMechanic}
          className="group relative p-6 bg-gradient-to-b from-rovia-card to-[#101B2A] border border-rovia-border hover:border-rovia-orange/80 rounded-2xl shadow-xl transition-all duration-300 cursor-pointer hover:shadow-rovia-orange/10 hover:-translate-y-0.5"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-rovia-orange/10 border border-rovia-orange/30 flex items-center justify-center text-rovia-orange group-hover:scale-110 transition-transform flex-shrink-0">
              <Wrench className="w-6 h-6" />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white group-hover:text-rovia-orange transition-colors">
                    Je suis mécanicien
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-rovia-orange bg-rovia-orange/10 px-2 py-0.5 rounded border border-rovia-orange/30">
                    Pro
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-rovia-orange group-hover:translate-x-1 transition-all" />
              </div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Je souhaite proposer mes services professionnels, recevoir des demandes et développer mes revenus.
              </p>

              <div className="mt-2 text-[10px] text-amber-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-amber-400" />
                <span>Validation préalable obligatoire par l&apos;administrateur</span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectMechanic();
                }}
                className="mt-4 w-full py-2.5 px-4 bg-rovia-orange/15 hover:bg-rovia-orange text-orange-300 hover:text-slate-950 text-xs font-bold rounded-xl border border-rovia-orange/30 transition-all flex items-center justify-center gap-1.5"
              >
                <span>Créer un compte mécanicien</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Login Link */}
      <div className="text-center pb-4 pt-2 border-t border-slate-800/80">
        <p className="text-xs text-slate-400">
          Vous avez déjà un compte ?{" "}
          <button
            onClick={onGoToLogin}
            className="text-cyan-400 font-bold hover:underline inline-flex items-center gap-1 ml-1"
          >
            <span>Se connecter</span>
            <LogIn className="w-3.5 h-3.5" />
          </button>
        </p>
      </div>
    </div>
  );
}
