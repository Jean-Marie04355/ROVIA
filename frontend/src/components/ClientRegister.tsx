"use client";

import { useState } from "react";
import { User, Phone, Mail, Lock, ShieldCheck, ArrowLeft, CheckCircle2, ChevronRight, RefreshCw } from "lucide-react";

interface ClientRegisterProps {
  onBack: () => void;
  onSuccess: (userData: { firstName: string; lastName: string; phone: string; email?: string }) => void;
  onGoToLogin: () => void;
}

export default function ClientRegister({ onBack, onSuccess, onGoToLogin }: ClientRegisterProps) {
  const [step, setStep] = useState<"form" | "otp">("form");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [countryCode, setCountryCode] = useState("+225");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCode, setOtpCode] = useState(["", "", "", "", "", ""]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!firstName || !lastName || !phoneNumber || !password) {
      setErrorMessage("Veuillez renseigner tous les champs obligatoires (*).");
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

    setStep("otp");
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    const newOtp = [...otpCode];
    newOtp[index] = value;
    setOtpCode(newOtp);

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const fullCode = otpCode.join("");
    if (fullCode.length < 6) {
      setErrorMessage("Veuillez saisir le code complet à 6 chiffres.");
      setIsSubmitting(false);
      return;
    }

    setTimeout(() => {
      setIsSubmitting(false);
      onSuccess({
        firstName,
        lastName,
        phone: `${countryCode} ${phoneNumber}`,
        email: email || undefined,
      });
    }, 800);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Top Header */}
      <div>
        <button
          onClick={step === "otp" ? () => setStep("form") : onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-bold transition mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{step === "otp" ? "Modifier mes informations" : "Changer de profil"}</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shadow-sm">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">Créer un compte Client</h1>
            <p className="text-xs text-slate-500 font-medium">
              {step === "form" ? "Remplissez vos informations personnelles" : "Vérification du numéro de téléphone"}
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="my-4 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-semibold">
          {errorMessage}
        </div>
      )}

      {/* STEP 1: FORM */}
      {step === "form" ? (
        <form onSubmit={handleSubmitForm} className="space-y-3.5 my-auto py-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Prénom *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex: Jean"
                className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nom *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex: Dupont"
                className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Numéro de téléphone *</label>
            <div className="flex gap-2">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="px-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 font-bold focus:outline-none focus:border-rose-500 shadow-sm"
              >
                <option value="+225">🇨🇮 +225</option>
                <option value="+33">🇫🇷 +33</option>
                <option value="+221">🇸🇳 +221</option>
                <option value="+237">🇨🇲 +237</option>
                <option value="+229">🇧🇯 +229</option>
                <option value="+226">🇧🇫 +226</option>
              </select>
              <div className="relative flex-1">
                <input
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="07 00 00 00 00"
                  className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm font-medium"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-1 font-medium">Un code OTP sécurisé vous sera envoyé par SMS.</p>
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
                placeholder="jean.dupont@email.com"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm"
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
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm"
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
                  className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-500 shadow-sm"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-4 py-4 bg-rose-600 hover:bg-rose-700 text-white font-black text-sm rounded-2xl shadow-yango-elevated transition flex items-center justify-center gap-2"
          >
            <span>Continuer vers la vérification OTP</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        /* STEP 2: OTP VERIFICATION */
        <form onSubmit={handleVerifyOtp} className="my-auto py-4 text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto mb-4 shadow-sm">
            <ShieldCheck className="w-8 h-8" />
          </div>

          <h2 className="text-lg font-black text-slate-900">Vérification de votre numéro</h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Code envoyé au <strong className="text-slate-900">{countryCode} {phoneNumber}</strong>
          </p>

          <div className="my-4 p-2.5 bg-slate-100 border border-slate-200 rounded-xl inline-block text-xs text-slate-700 font-medium">
            💡 Astuce démo : Saisissez <span className="font-bold underline text-rose-600">123456</span> pour valider
          </div>

          {/* 6 Digit Inputs */}
          <div className="flex justify-center gap-2 my-6">
            {otpCode.map((digit, idx) => (
              <input
                key={idx}
                id={`otp-input-${idx}`}
                type="text"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(idx, e.target.value)}
                className="w-12 h-14 text-center text-xl font-black bg-white border-2 border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:border-rose-600 shadow-sm"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white font-black text-sm rounded-2xl shadow-yango-elevated transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>Vérifier et créer mon compte</span>
          </button>

          <p className="text-xs text-slate-500 mt-4 font-medium">
            Code non reçu ?{" "}
            <button
              type="button"
              onClick={() => setOtpCode(["1", "2", "3", "4", "5", "6"])}
              className="text-rose-600 hover:underline font-bold"
            >
              Remplir automatiquement (Démo)
            </button>
          </p>
        </form>
      )}

      {/* Footer */}
      <div className="text-center pb-4 pt-4 border-t border-slate-200">
        <p className="text-xs text-slate-500 font-medium">
          Vous avez déjà un compte ?{" "}
          <button onClick={onGoToLogin} className="text-rose-600 font-bold hover:underline">
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
}
