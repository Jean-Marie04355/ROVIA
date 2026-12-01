"use client";

import { useState } from "react";
import { Wrench, Phone, Mail, Lock, FileText, ArrowLeft, Upload, CheckCircle2, ChevronRight, ShieldAlert, Award, MapPin, RefreshCw, AlertCircle, LogIn, UserPlus } from "lucide-react";
import { AuthenticatedUser, registerMechanic } from "@/lib/api";

interface MechanicRegisterProps {
  showModeTabs?: boolean;
  onBack: () => void;
  onSuccess: (user: AuthenticatedUser) => void;
  onGoToLogin: () => void;
}

export default function MechanicRegister({ showModeTabs = false, onBack, onSuccess, onGoToLogin }: MechanicRegisterProps) {
  const [step, setStep] = useState<1 | 2>(1);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [countryCode, setCountryCode] = useState("+229");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [experienceYears, setExperienceYears] = useState("5");
  const [interventionZone, setInterventionZone] = useState("Cotonou (Dantokpa, Akpakpa, Haie Vive)");

  const availableSpecialties = [
    "Moteur thermique",
    "Véhicules hybrides & électriques",
    "Électricité & Électronique auto",
    "Diagnostic valise & OBD",
    "Freinage & Suspension",
    "Pneumatique & Géométrie",
    "Climatisation",
    "Dépannage & Remorquage 24/7",
    "Motos & Scooters",
    "Poids lourds & Utilitaires",
  ];
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([
    "Moteur thermique",
    "Diagnostic valise & OBD",
  ]);

  const [idCardFile, setIdCardFile] = useState<{ fileName: string; fileBase64?: string } | null>(null);
  const [proLicenseFile, setProLicenseFile] = useState<{ fileName: string; fileBase64?: string } | null>(null);
  const [photoFile, setPhotoFile] = useState<{ fileName: string; fileBase64?: string } | null>(null);

  const readFileAsBase64 = (
    file: File | undefined,
    setter: (val: { fileName: string; fileBase64?: string } | null) => void
  ) => {
    if (!file) {
      setter(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setter({
        fileName: file.name,
        fileBase64: typeof reader.result === "string" ? reader.result : undefined,
      });
    };
    reader.readAsDataURL(file);
  };

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleSpecialty = (item: string) => {
    if (selectedSpecialties.includes(item)) {
      setSelectedSpecialties(selectedSpecialties.filter((s) => s !== item));
    } else {
      setSelectedSpecialties([...selectedSpecialties, item]);
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanPhone = phone.replace(/[\s().-]/g, "");
    if (!firstName.trim() || !lastName.trim() || !cleanPhone || !password) {
      setErrorMessage("Prénom, nom, numéro de téléphone et mot de passe sont obligatoires (*).");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    if (selectedSpecialties.length === 0) {
      setErrorMessage("Veuillez sélectionner au moins une spécialité mécanique.");
      return;
    }

    setStep(2);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!idCardFile || !proLicenseFile) {
      setErrorMessage("La pièce d'identité (CIP/CNI) et le justificatif professionnel sont obligatoires.");
      return;
    }

    const cleanDigits = phone.replace(/[\s().-]/g, "");
    const fullPhone = cleanDigits.startsWith("+") ? cleanDigits : `${countryCode}${cleanDigits}`;

    setIsSubmitting(true);
    const res = await registerMechanic({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      businessName: businessName.trim() || undefined,
      phone: fullPhone,
      email: email.trim() || undefined,
      password,
      experienceYears: parseInt(experienceYears, 10),
      interventionZone: interventionZone.trim() || "Cotonou, Bénin",
      specialties: selectedSpecialties,
      documents: [
        { type: "ID_CARD", fileName: idCardFile.fileName, fileBase64: idCardFile.fileBase64, status: "PENDING" },
        {
          type: "BUSINESS_LICENSE",
          fileName: proLicenseFile.fileName,
          fileBase64: proLicenseFile.fileBase64,
          status: "PENDING",
        },
        ...(photoFile
          ? [{ type: "PHOTO", fileName: photoFile.fileName, fileBase64: photoFile.fileBase64, status: "PENDING" }]
          : []),
      ],
    });
    setIsSubmitting(false);

    if (!res.success || !res.user) {
      setErrorMessage(res.error || "Impossible de soumettre votre dossier.");
      return;
    }

    onSuccess(res.user);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-lg mx-auto w-full">
      {/* Top Header */}
      <div>
        <button
          onClick={step === 2 ? () => setStep(1) : onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-bold transition mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{step === 2 ? "Retour aux informations" : "Retour"}</span>
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md">
              <Wrench className="w-6 h-6 text-[#F28A38]" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">Compte Mécanicien Pro</h1>
              <p className="text-xs text-slate-500 font-medium">
                Étape {step}/2 : {step === 1 ? "Profil & Spécialités" : "Justificatifs obligatoires"}
              </p>
            </div>
          </div>

          <span className="text-xs font-bold px-2.5 py-1 bg-[#F28A38] text-white rounded-full">
            Pro
          </span>
        </div>

        {showModeTabs && step === 1 && (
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
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-black bg-white text-[#F28A38] shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Devenir partenaire</span>
            </button>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="my-3 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 ? (
        <form onSubmit={handleNextStep} className="space-y-3.5 my-auto py-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Prénom *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex: Mamadou"
                className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nom *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex: Koné"
                className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nom commercial ou atelier <span className="text-slate-400 font-normal">(facultatif)</span>
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Ex: Garage Koné Dépannage Pro"
              className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Numéro de téléphone *</label>
            <div className="flex gap-2">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="px-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 font-bold focus:outline-none focus:border-slate-900 shadow-sm"
              >
                <option value="+229">🇧🇯 +229</option>
                <option value="+228">🇹🇬 +228</option>
                <option value="+225">🇨🇮 +225</option>
                <option value="+226">🇧🇫 +226</option>
                <option value="+221">🇸🇳 +221</option>
              </select>
              <div className="relative flex-1">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="97 12 34 56"
                  className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm font-medium"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>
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
                placeholder="Ex: atelier@email.com (si vous en avez une)"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Expérience</label>
              <select
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 font-semibold focus:outline-none focus:border-slate-900 shadow-sm"
              >
                <option value="1">1 à 2 ans</option>
                <option value="3">3 à 5 ans</option>
                <option value="7">6 à 10 ans</option>
                <option value="12">+10 ans d&apos;expertise</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mot de passe *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 caractères"
                  className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Zone d&apos;intervention</label>
            <div className="relative">
              <input
                type="text"
                value={interventionZone}
                onChange={(e) => setInterventionZone(e.target.value)}
                placeholder="Ex: Cotonou (Dantokpa, Akpakpa, Haie Vive...)"
                className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
              />
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Spécialités mécaniques déclarées *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableSpecialties.map((spec) => {
                const isSelected = selectedSpecialties.includes(spec);
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => toggleSpecialty(spec)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {isSelected ? "✓ " : "+ "} {spec}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-4 py-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Passer aux documents justificatifs</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        /* STEP 2 */
        <form onSubmit={handleFinalSubmit} className="space-y-4 my-auto py-4">
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 leading-relaxed font-medium">
              <strong>Validation préalable obligatoire :</strong> Votre compte sera créé immédiatement, puis validé par l&apos;administrateur ROVIA avant votre mise en ligne sur le radar client.
            </p>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#F28A38]" />
                <span className="text-xs font-bold text-slate-900">1. Pièce d&apos;identité (CIP / CNI / Passeport) *</span>
              </div>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                Requis
              </span>
            </div>
            <label className="cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-300 hover:border-slate-900 rounded-xl text-xs text-slate-700 bg-slate-50 transition font-semibold">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>{idCardFile?.fileName || "Sélectionner votre pièce d'identité (photo ou PDF)"}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => readFileAsBase64(e.target.files?.[0], setIdCardFile)}
              />
            </label>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#247BCE]" />
                <span className="text-xs font-bold text-slate-900">2. Justificatif d&apos;activité ou diplôme *</span>
              </div>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                Requis
              </span>
            </div>
            <label className="cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-300 hover:border-slate-900 rounded-xl text-xs text-slate-700 bg-slate-50 transition font-semibold">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>{proLicenseFile?.fileName || "Sélectionner attestation, diplôme ou registre"}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => readFileAsBase64(e.target.files?.[0], setProLicenseFile)}
              />
            </label>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-bold text-slate-900">3. Photo du mécanicien ou de l&apos;atelier</span>
              </div>
              <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-semibold">
                Facultatif
              </span>
            </div>
            <label className="cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-300 hover:border-slate-900 rounded-xl text-xs text-slate-700 bg-slate-50 transition font-semibold">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>{photoFile?.fileName || "Sélectionner une photo"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => readFileAsBase64(e.target.files?.[0], setPhotoFile)}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-4 py-4 bg-[#F28A38] hover:bg-[#E07A2A] text-white font-black text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{isSubmitting ? "Envoi du dossier..." : "Soumettre mon dossier à l'administrateur"}</span>
          </button>
        </form>
      )}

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
