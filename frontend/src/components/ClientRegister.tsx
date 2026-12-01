"use client";

import { useState } from "react";
import { User, Phone, Mail, Lock, ArrowLeft, CheckCircle2, RefreshCw, AlertCircle, LogIn, UserPlus } from "lucide-react";
import { AuthenticatedUser, registerClient } from "@/lib/api";

interface ClientRegisterProps {
  showModeTabs?: boolean;
  onBack: () => void;
  onSuccess: (user: AuthenticatedUser) => void;
  onGoToLogin: () => void;
}

export default function ClientRegister({ showModeTabs = false, onBack, onSuccess, onGoToLogin }: ClientRegisterProps) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [countryCode, setCountryCode] = useState("+229");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanDigits = phoneNumber.replace(/[\s().-]/g, "");
    if (!firstName.trim() || !lastName.trim() || !cleanDigits || !password) {
      setErrorMessage("Veuillez renseigner votre prénom, nom, numéro de téléphone et mot de passe.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Le mot de passe doit comporter au moins 6 caractères.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Les mots de passe ne correspondent pas.");
      return;
    }

    const fullPhone = cleanDigits.startsWith("+") ? cleanDigits : `${countryCode}${cleanDigits}`;

    setIsSubmitting(true);
    const res = await registerClient({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: fullPhone,
      email: email.trim() || undefined,
      password,
    });
    setIsSubmitting(false);

    if (!res.success || !res.user) {
      setErrorMessage(res.error || "Impossible de créer le compte client.");
      return;
    }

    onSuccess(res.user);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-lg mx-auto w-full">
      {/* Top Header */}
      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-bold transition mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à l&apos;accueil</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#247BCE] text-white flex items-center justify-center shadow-md">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">Espace Client ROVIA</h1>
            <p className="text-xs text-slate-500 font-medium">
              Créez votre compte rapidement avec votre numéro de téléphone
            </p>
          </div>
        </div>
      </div>

      {showModeTabs && (
        <div className="grid grid-cols-2 gap-1.5 bg-slate-200/80 p-1.5 rounded-2xl mt-5">
          <button
            type="button"
            onClick={onGoToLogin}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black text-slate-600 hover:text-slate-900 transition cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Se connecter</span>
          </button>
          <button
            type="button"
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black bg-white text-[#247BCE] shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Créer un compte</span>
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="my-4 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmitForm} className="space-y-3.5 my-auto py-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Prénom *</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Ex: Jean-Marie"
              className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nom *</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Ex: Dossou"
              className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Numéro de téléphone *</label>
          <div className="flex gap-2">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="px-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 font-bold focus:outline-none focus:border-[#247BCE] shadow-sm"
            >
              <option value="+229">🇧🇯 +229</option>
              <option value="+228">🇹🇬 +228</option>
              <option value="+225">🇨🇮 +225</option>
              <option value="+226">🇧🇫 +226</option>
              <option value="+221">🇸🇳 +221</option>
              <option value="+237">🇨🇲 +237</option>
              <option value="+33">🇫🇷 +33</option>
            </select>
            <div className="relative flex-1">
              <input
                type="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="97 12 34 56"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm font-medium"
              />
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-1 font-medium">
            Votre numéro servira d&apos;identifiant principal pour vous connecter.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Adresse e-mail <span className="text-slate-400 font-normal">(facultative)</span>
          </label>
          <div className="relative">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ex: nom@email.com (si vous en avez une)"
              className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm"
            />
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mot de passe *</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 caractères"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Confirmation *</label>
            <div className="relative">
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-4 py-4 bg-[#247BCE] hover:bg-blue-700 text-white font-black text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{isSubmitting ? "Création en cours..." : "Créer mon compte Client"}</span>
        </button>
      </form>

      {/* Footer */}
      <div className="text-center pb-4 pt-4 border-t border-slate-200">
        <p className="text-xs text-slate-500 font-medium">
          Vous avez déjà un compte ?{" "}
          <button onClick={onGoToLogin} className="text-[#247BCE] font-black hover:underline cursor-pointer">
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
}
