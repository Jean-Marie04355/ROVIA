"use client";

import { useState } from "react";
import { Wrench, Phone, Mail, Lock, FileText, ArrowLeft, Upload, CheckCircle2, ChevronRight, ShieldAlert, Award, MapPin } from "lucide-react";

interface MechanicRegisterProps {
  onBack: () => void;
  onSuccess: (mechanicData: any) => void;
  onGoToLogin: () => void;
}

export default function MechanicRegister({ onBack, onSuccess, onGoToLogin }: MechanicRegisterProps) {
  const [step, setStep] = useState<1 | 2>(1);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [experienceYears, setExperienceYears] = useState("5");
  const [interventionZone, setInterventionZone] = useState("Abidjan (Cocody, Plateau, Marcory)");
  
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

  const [idCardFile, setIdCardFile] = useState<string | null>("cni_scan_certifie.pdf");
  const [proLicenseFile, setProLicenseFile] = useState<string | null>("attestation_qualification.pdf");
  const [photoFile, setPhotoFile] = useState<string | null>("photo_identite_pro.jpg");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

    if (!firstName || !lastName || !phone || !email || !password) {
      setErrorMessage("Veuillez renseigner tous les champs obligatoires (*).");
      return;
    }

    if (selectedSpecialties.length === 0) {
      setErrorMessage("Veuillez sélectionner au moins une spécialité mécanique.");
      return;
    }

    setStep(2);
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!idCardFile || !proLicenseFile) {
      setErrorMessage("La pièce d'identité et le justificatif professionnel sont obligatoires.");
      return;
    }

    onSuccess({
      firstName,
      lastName,
      businessName,
      phone,
      email,
      experienceYears: parseInt(experienceYears, 10),
      interventionZone,
      specialties: selectedSpecialties,
      documents: [
        { type: "ID_CARD", fileName: idCardFile, status: "PENDING" },
        { type: "BUSINESS_LICENSE", fileName: proLicenseFile, status: "PENDING" },
        { type: "PHOTO", fileName: photoFile, status: "PENDING" },
      ],
      verificationStatus: "PENDING",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Top Header */}
      <div>
        <button
          onClick={step === 2 ? () => setStep(1) : onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 font-bold transition mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{step === 2 ? "Retour aux informations" : "Changer de profil"}</span>
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md">
              <Wrench className="w-6 h-6 text-rose-500" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">Compte Mécanicien Pro</h1>
              <p className="text-xs text-slate-500 font-medium">Étape {step}/2 : {step === 1 ? "Profil & Spécialités" : "Justificatifs obligatoires"}</p>
            </div>
          </div>

          <span className="text-xs font-bold px-2.5 py-1 bg-slate-900 text-white rounded-full">
            Pro
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="my-3 p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs font-semibold">
          {errorMessage}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Téléphone *</label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+225 07 12 34 56 78"
                  className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email pro *</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@atelier.com"
                  className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 shadow-sm"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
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
                  placeholder="••••••••"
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
                placeholder="Ex: Abidjan (Cocody, Plateau, Marcory...)"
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
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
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
            className="w-full mt-4 py-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-sm rounded-2xl shadow-yango-elevated transition flex items-center justify-center gap-2"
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
              <strong>Validation préalable obligatoire :</strong> Aucun mécanicien ne peut exercer sur ROVIA sans l&apos;approbation de ses documents par l&apos;administrateur.
            </p>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-rose-600" />
                <span className="text-xs font-bold text-slate-900">1. Pièce d&apos;identité officielle (CNI / Passeport) *</span>
              </div>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                Requis
              </span>
            </div>
            <label className="cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-300 hover:border-slate-900 rounded-xl text-xs text-slate-700 bg-slate-50 transition">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>{idCardFile || "Téléverser la pièce d'identité"}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setIdCardFile(e.target.files?.[0]?.name || "cni_document.pdf")}
              />
            </label>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold text-slate-900">2. Justificatif d&apos;activité ou diplôme mécanique *</span>
              </div>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold">
                Requis
              </span>
            </div>
            <label className="cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-300 hover:border-slate-900 rounded-xl text-xs text-slate-700 bg-slate-50 transition">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>{proLicenseFile || "Téléverser attestation / diplôme"}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setProLicenseFile(e.target.files?.[0]?.name || "certificat_qualification.pdf")}
              />
            </label>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-bold text-slate-900">3. Photo professionnelle du mécanicien *</span>
              </div>
              <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-semibold">
                Profil
              </span>
            </div>
            <label className="cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-300 hover:border-slate-900 rounded-xl text-xs text-slate-700 bg-slate-50 transition">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>{photoFile || "Téléverser photo professionnelle"}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setPhotoFile(e.target.files?.[0]?.name || "photo_mecanicien.jpg")}
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full mt-4 py-4 bg-slate-900 hover:bg-slate-800 text-white font-black text-sm rounded-2xl shadow-yango-elevated transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Soumettre mon dossier à l&apos;administrateur</span>
          </button>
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
