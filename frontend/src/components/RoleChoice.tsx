"use client";

import { Wrench, User, ShieldCheck, ChevronRight, LogIn, ArrowRight } from "lucide-react";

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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Header with ROVIA branding */}
      <div className="text-center pt-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-to-tr from-rose-600 via-rose-500 to-orange-500 p-1 shadow-yango-elevated mb-4">
          <div className="w-full h-full bg-white rounded-[20px] flex items-center justify-center">
            <Wrench className="w-8 h-8 text-rose-600" />
          </div>
        </div>

        <h1 className="text-3xl font-black text-slate-900 tracking-tight">
          Bienvenue sur <span className="bg-gradient-to-r from-rose-600 to-orange-500 bg-clip-text text-transparent">ROVIA</span>
        </h1>
        <p className="text-sm text-slate-500 mt-2 font-medium">
          Dépannage mécanique d&apos;urgence à la demande
        </p>
      </div>

      {/* Two Role Selection Cards (Yango / Uber style) */}
      <div className="space-y-4 my-auto py-6">
        {/* CARTE CLIENT */}
        <div
          onClick={onSelectClient}
          className="group relative p-6 bg-white border border-slate-200/80 hover:border-rose-500 rounded-3xl shadow-yango hover:shadow-yango-elevated transition-all duration-300 cursor-pointer hover:-translate-y-1"
        >
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 group-hover:scale-105 transition-transform flex-shrink-0">
              <User className="w-7 h-7" />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-slate-900 group-hover:text-rose-600 transition-colors">
                  Je suis un client
                </h3>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-rose-600 group-hover:translate-x-1 transition-all" />
              </div>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed font-medium">
                J&apos;ai besoin d&apos;un mécanicien certifié pour une panne, une batterie ou un remorquage rapide.
              </p>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectClient();
                }}
                className="mt-4 w-full py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
              >
                <span>Commander un dépannage (Compte client)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* CARTE MÉCANICIEN */}
        <div
          onClick={onSelectMechanic}
          className="group relative p-6 bg-white border border-slate-200/80 hover:border-slate-800 rounded-3xl shadow-yango hover:shadow-yango-elevated transition-all duration-300 cursor-pointer hover:-translate-y-1"
        >
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
              <Wrench className="w-7 h-7 text-rose-500" />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-slate-900">
                    Je suis mécanicien
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-300">
                    Pro
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-1 transition-all" />
              </div>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed font-medium">
                Je souhaite proposer mes services mécaniques, recevoir des missions et développer ma clientèle.
              </p>

              <div className="mt-2.5 text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                <span>Validation obligatoire par l&apos;administrateur avant d&apos;exercer</span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectMechanic();
                }}
                className="mt-4 w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
              >
                <span>Créer mon compte professionnel</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Login Link */}
      <div className="text-center pb-6 pt-2">
        <p className="text-xs text-slate-500 font-medium">
          Vous avez déjà un compte ?{" "}
          <button
            onClick={onGoToLogin}
            className="text-rose-600 font-bold hover:underline inline-flex items-center gap-1 ml-1"
          >
            <span>Se connecter</span>
            <LogIn className="w-3.5 h-3.5" />
          </button>
        </p>
      </div>
    </div>
  );
}
