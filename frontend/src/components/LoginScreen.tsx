"use client";

import { useState, useEffect } from "react";
import { User, Wrench, Shield, Lock, Phone, ArrowLeft, LogIn, Eye, EyeOff, AlertCircle, RefreshCw, UserPlus } from "lucide-react";
import { AuthenticatedUser, loginUser } from "@/lib/api";

interface LoginScreenProps {
  initialRole?: "CLIENT" | "MECHANIC" | "ADMIN";
  lockedRole?: "CLIENT" | "MECHANIC" | "ADMIN";
  onBack: () => void;
  onLoginSuccess: (role: "CLIENT" | "MECHANIC" | "ADMIN", user: AuthenticatedUser) => void;
  onGoToRegister: (preferredRole?: "CLIENT" | "MECHANIC") => void;
}

export default function LoginScreen({
  initialRole = "CLIENT",
  lockedRole,
  onBack,
  onLoginSuccess,
  onGoToRegister,
}: LoginScreenProps) {
  const effectiveInitial = lockedRole || initialRole;
  const [activeTab, setActiveTab] = useState<"CLIENT" | "MECHANIC" | "ADMIN">(effectiveInitial);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setActiveTab(lockedRole || initialRole);
    setErrorMessage(null);
  }, [initialRole, lockedRole]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier.trim() || !password) {
      setErrorMessage("Veuillez renseigner votre numéro de téléphone (ou e-mail) et votre mot de passe.");
      return;
    }

    setIsSubmitting(true);
    const res = await loginUser({
      identifier: identifier.trim(),
      password,
      role: activeTab,
    });
    setIsSubmitting(false);

    if (!res.success || !res.user) {
      setErrorMessage(res.error || "Identifiant ou mot de passe incorrect.");
      return;
    }

    onLoginSuccess(res.user.role, res.user);
  };

  const spaceTitle =
    lockedRole === "CLIENT"
      ? "Espace Client ROVIA"
      : lockedRole === "MECHANIC"
      ? "Espace Mécanicien Pro"
      : lockedRole === "ADMIN"
      ? "Administration ROVIA"
      : "Connexion ROVIA";

  const spaceSubtitle =
    lockedRole === "CLIENT"
      ? "Connectez-vous ou créez un compte pour demander un dépannage."
      : lockedRole === "MECHANIC"
      ? "Connectez-vous à votre atelier ou inscrivez-vous pour intervenir."
      : lockedRole === "ADMIN"
      ? "Accès strictement réservé à la supervision ROVIA."
      : "Authentification sécurisée par téléphone (ou e-mail) et mot de passe.";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-lg mx-auto w-full">
      {/* Top Bar */}
      <div>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-bold transition mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à l&apos;accueil</span>
        </button>

        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center font-black text-sm shadow-md ${
              activeTab === "CLIENT"
                ? "bg-[#247BCE]"
                : activeTab === "MECHANIC"
                ? "bg-[#F28A38]"
                : "bg-indigo-600"
            }`}
          >
            {activeTab === "CLIENT" ? (
              <User className="w-5 h-5" />
            ) : activeTab === "MECHANIC" ? (
              <Wrench className="w-5 h-5" />
            ) : (
              <Shield className="w-5 h-5" />
            )}
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900">{spaceTitle}</h1>
            <p className="text-xs text-slate-500 font-medium">{spaceSubtitle}</p>
          </div>
        </div>
      </div>

      {/* Mode or Role Selection Tabs & Form */}
      <div className="my-auto py-6">
        {/* Si l'espace est dédié à Client ou Mécanicien : 2 onglets clairs (Connexion / Créer un compte) */}
        {(lockedRole === "CLIENT" || lockedRole === "MECHANIC") && (
          <div className="grid grid-cols-2 gap-1.5 bg-slate-200/80 p-1.5 rounded-2xl mb-6">
            <button
              type="button"
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black bg-white shadow-sm ${
                lockedRole === "CLIENT" ? "text-[#247BCE]" : "text-[#F28A38]"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Se connecter</span>
            </button>
            <button
              type="button"
              onClick={() => onGoToRegister(lockedRole)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black text-slate-600 hover:text-slate-900 transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{lockedRole === "CLIENT" ? "Créer un compte" : "Devenir partenaire"}</span>
            </button>
          </div>
        )}

        {/* Si accès générique sans rôle verrouillé : sélection du rôle */}
        {!lockedRole && (
          <div className="grid grid-cols-3 gap-1.5 bg-slate-200/80 p-1.5 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => {
                setActiveTab("CLIENT");
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                activeTab === "CLIENT"
                  ? "bg-white text-[#247BCE] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Client</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("MECHANIC");
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                activeTab === "MECHANIC"
                  ? "bg-white text-[#F28A38] shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Mécanicien</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("ADMIN");
                setErrorMessage(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black transition cursor-pointer ${
                activeTab === "ADMIN"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-bold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {activeTab === "ADMIN"
                ? "Téléphone ou Email Administrateur"
                : "Numéro de téléphone (ou E-mail)"}
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  activeTab === "ADMIN"
                    ? "admin@rovia.bj ou +229 90 00 00 01"
                    : "Ex: +229 97 12 34 56 ou 97123456"
                }
                className="w-full pl-10 pr-3 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm font-semibold"
              />
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Mot de passe</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#247BCE] shadow-sm font-semibold"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`w-full py-4 text-white font-black text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
              activeTab === "MECHANIC"
                ? "bg-[#F28A38] hover:bg-[#E07A2A]"
                : activeTab === "ADMIN"
                ? "bg-indigo-600 hover:bg-indigo-700"
                : "bg-[#247BCE] hover:bg-blue-700"
            }`}
          >
            {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            <span>
              {isSubmitting
                ? "Vérification..."
                : activeTab === "CLIENT"
                ? "Accéder à l'Espace Client"
                : activeTab === "MECHANIC"
                ? "Accéder à l'Espace Pro"
                : "Accéder à l'Administration"}
            </span>
          </button>
        </form>
      </div>

      {/* Footer */}
      <div className="text-center pb-4 pt-4 border-t border-slate-200">
        {activeTab === "ADMIN" ? (
          <p className="text-xs text-slate-400 font-medium">
            Accès strictement réservé à l&apos;équipe d&apos;administration ROVIA.
          </p>
        ) : (
          <p className="text-xs text-slate-500 font-medium">
            Nouveau sur ROVIA ?{" "}
            <button
              type="button"
              onClick={() => onGoToRegister(activeTab === "MECHANIC" ? "MECHANIC" : "CLIENT")}
              className="text-[#247BCE] font-black hover:underline cursor-pointer"
            >
              Créer un compte {activeTab === "MECHANIC" ? "Mécanicien" : "Client"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
