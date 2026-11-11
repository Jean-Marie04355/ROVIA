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
  const [resendCountdown, setResendCountdown] = useState(45);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!firstName || !lastName || !phoneNumber || !password) {
      setErrorMessage("Veuillez remplir tous les champs obligatoires (*).");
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

    // Move to OTP verification step
    setStep("otp");
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1);
    const newOtp = [...otpCode];
    newOtp[index] = value;
    setOtpCode(newOtp);

    // Auto focus next input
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

    // Simulated successful OTP verification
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
    <div className="min-h-screen bg-[#0B131E] flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Top Header */}
      <div>
        <button
          onClick={step === "otp" ? () => setStep("form") : onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{step === "otp" ? "Modifier mes informations" : "Changer de profil"}</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Compte Client</h1>
            <p className="text-xs text-slate-400">
              {step === "form" ? "Remplissez vos informations personnelles" : "Vérification du numéro de téléphone"}
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="my-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs">
          {errorMessage}
        </div>
      )}

      {/* STEP 1: FORM */}
      {step === "form" ? (
        <form onSubmit={handleSubmitForm} className="space-y-4 my-auto py-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Prénom *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex: Jean"
                className="w-full px-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nom *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex: Dupont"
                className="w-full px-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Téléphone avec indicatif */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Numéro de téléphone *</label>
            <div className="flex gap-2">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="px-2.5 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white focus:outline-none focus:border-cyan-500"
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
                  className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Un code OTP vous sera envoyé par SMS pour vérification.</p>
          </div>

          {/* Email facultatif */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Adresse e-mail <span className="text-slate-500 font-normal">(facultative)</span>
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jean.dupont@email.com"
                className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
          </div>

          {/* Mot de passe */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Mot de passe *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Confirmation *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-4 py-3 bg-gradient-to-r from-cyan-500 to-rovia-electric hover:from-cyan-400 hover:to-sky-500 text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-cyan-500/20 transition flex items-center justify-center gap-2"
          >
            <span>Continuer vers la vérification OTP</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        /* STEP 2: OTP VERIFICATION */
        <form onSubmit={handleVerifyOtp} className="my-auto py-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto mb-4">
            <ShieldCheck className="w-7 h-7" />
          </div>

          <h2 className="text-lg font-bold text-white">Vérification de votre numéro</h2>
          <p className="text-xs text-slate-400 mt-1">
            Un code à 6 chiffres a été envoyé au <strong className="text-white">{countryCode} {phoneNumber}</strong>
          </p>

          <div className="my-3 p-2 bg-slate-900 border border-slate-800 rounded-lg inline-block text-[11px] text-cyan-300">
            💡 Astuce démo : Saisissez <span className="font-bold underline">123456</span> pour valider instantanément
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
                className="w-11 h-12 text-center text-lg font-black bg-rovia-card border border-rovia-border rounded-xl text-white focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-gradient-to-r from-cyan-500 to-rovia-electric hover:from-cyan-400 hover:to-sky-500 text-slate-950 font-bold text-sm rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>Vérifier et créer mon compte</span>
          </button>

          <p className="text-xs text-slate-500 mt-4">
            Vous n&apos;avez pas reçu le code ?{" "}
            <button
              type="button"
              onClick={() => setOtpCode(["1", "2", "3", "4", "5", "6"])}
              className="text-cyan-400 hover:underline font-semibold"
            >
              Remplir automatiquement (Démo)
            </button>
          </p>
        </form>
      )}

      {/* Footer */}
      <div className="text-center pb-2 pt-4 border-t border-slate-800/80">
        <p className="text-xs text-slate-400">
          Vous avez déjà un compte ?{" "}
          <button onClick={onGoToLogin} className="text-cyan-400 font-bold hover:underline">
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
}
