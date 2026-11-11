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

  // Step 1: Personal & Professional Infos
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [experienceYears, setExperienceYears] = useState("5");
  const [interventionZone, setInterventionZone] = useState("Abidjan (Cocody, Plateau, Marcory)");
  
  // Specialties selection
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

  // Step 2: Documents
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

    // Success -> proceed to Pending Verification Portal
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
    <div className="min-h-screen bg-[#0B131E] flex flex-col justify-between p-6 max-w-lg mx-auto">
      {/* Top Header */}
      <div>
        <button
          onClick={step === 2 ? () => setStep(1) : onBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{step === 2 ? "Retour aux informations" : "Changer de profil"}</span>
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rovia-orange/10 border border-rovia-orange/30 flex items-center justify-center text-rovia-orange">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white">Compte Mécanicien Pro</h1>
              <p className="text-xs text-slate-400">Étape {step}/2 : {step === 1 ? "Profil & Spécialités" : "Justificatifs obligatoires"}</p>
            </div>
          </div>

          <span className="text-xs font-bold px-2 py-1 bg-rovia-orange/10 text-rovia-orange border border-rovia-orange/30 rounded-lg">
            Pro
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="my-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs">
          {errorMessage}
        </div>
      )}

      {/* STEP 1: INFORMATIONS PERSONNELLES & SPÉCIALITÉS */}
      {step === 1 ? (
        <form onSubmit={handleNextStep} className="space-y-4 my-auto py-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Prénom *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex: Mamadou"
                className="w-full px-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rovia-orange"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nom *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex: Koné"
                className="w-full px-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rovia-orange"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Nom commercial ou atelier <span className="text-slate-500 font-normal">(facultatif)</span>
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Ex: Garage Koné Dépannage Pro"
              className="w-full px-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rovia-orange"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Téléphone *</label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+225 07 12 34 56 78"
                  className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rovia-orange"
                />
                <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email pro *</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@atelier.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rovia-orange"
                />
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Années d&apos;expérience</label>
              <select
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white focus:outline-none focus:border-rovia-orange"
              >
                <option value="1">1 à 2 ans</option>
                <option value="3">3 à 5 ans</option>
                <option value="7">6 à 10 ans</option>
                <option value="12">+10 ans d&apos;expertise</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Mot de passe *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rovia-orange"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Zone d&apos;intervention</label>
            <div className="relative">
              <input
                type="text"
                value={interventionZone}
                onChange={(e) => setInterventionZone(e.target.value)}
                placeholder="Ex: Abidjan (Cocody, Plateau, Yopougon...)"
                className="w-full pl-9 pr-3 py-2.5 bg-rovia-card border border-rovia-border rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rovia-orange"
              />
              <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>
          </div>

          {/* Specialties Tags */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Spécialités mécaniques déclarées *
            </label>
            <div className="flex flex-wrap gap-2">
              {availableSpecialties.map((spec) => {
                const isSelected = selectedSpecialties.includes(spec);
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => toggleSpecialty(spec)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      isSelected
                        ? "bg-rovia-orange text-slate-950 font-bold shadow-md shadow-rovia-orange/20"
                        : "bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700"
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
            className="w-full mt-4 py-3 bg-gradient-to-r from-rovia-orange to-amber-500 hover:from-amber-500 hover:to-rovia-orange text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-rovia-orange/20 transition flex items-center justify-center gap-2"
          >
            <span>Passer aux documents justificatifs</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        /* STEP 2: MANDATORY DOCUMENTS */
        <form onSubmit={handleFinalSubmit} className="space-y-4 my-auto py-4">
          <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-200 leading-relaxed">
              <strong>Validation préalable obligatoire :</strong> Aucun mécanicien ne peut exercer sur ROVIA sans l&apos;approbation de ses documents par l&apos;administrateur.
            </p>
          </div>

          {/* Document 1: Pièce d'identité */}
          <div className="p-4 bg-rovia-card border border-rovia-border rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-rovia-orange" />
                <span className="text-xs font-bold text-white">1. Pièce d&apos;identité officielle (CNI / Passeport) *</span>
              </div>
              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-semibold">
                Requis
              </span>
            </div>
            <div className="flex items-center gap-3 mt-2">
              <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-700 hover:border-rovia-orange rounded-lg text-xs text-slate-300 bg-slate-950 transition">
                <Upload className="w-4 h-4 text-rovia-orange" />
                <span>{idCardFile || "Téléverser la pièce d'identité"}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setIdCardFile(e.target.files?.[0]?.name || "cni_document.pdf")}
                />
              </label>
            </div>
          </div>

          {/* Document 2: Justificatif pro / diplôme */}
          <div className="p-4 bg-rovia-card border border-rovia-border rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-rovia-orange" />
                <span className="text-xs font-bold text-white">2. Justificatif d&apos;activité ou diplôme mécanique *</span>
              </div>
              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded font-semibold">
                Requis
              </span>
            </div>
            <div className="flex items-center gap-3 mt-2">
              <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-700 hover:border-rovia-orange rounded-lg text-xs text-slate-300 bg-slate-950 transition">
                <Upload className="w-4 h-4 text-rovia-orange" />
                <span>{proLicenseFile || "Téléverser attestation / diplôme"}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => setProLicenseFile(e.target.files?.[0]?.name || "certificat_qualification.pdf")}
                />
              </label>
            </div>
          </div>

          {/* Document 3: Photo du mécanicien */}
          <div className="p-4 bg-rovia-card border border-rovia-border rounded-xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-white">3. Photo professionnelle du mécanicien *</span>
              </div>
              <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                Profil
              </span>
            </div>
            <label className="cursor-pointer flex items-center justify-center gap-2 p-3 border border-dashed border-slate-700 hover:border-cyan-400 rounded-lg text-xs text-slate-300 bg-slate-950 transition">
              <Upload className="w-4 h-4 text-cyan-400" />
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
            className="w-full mt-4 py-3 bg-gradient-to-r from-rovia-orange to-amber-500 hover:from-amber-500 hover:to-rovia-orange text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-rovia-orange/20 transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Soumettre mon dossier à l&apos;administrateur</span>
          </button>
        </form>
      )}

      {/* Footer */}
      <div className="text-center pb-2 pt-4 border-t border-slate-800/80">
        <p className="text-xs text-slate-400">
          Vous avez déjà un compte ?{" "}
          <button onClick={onGoToLogin} className="text-rovia-orange font-bold hover:underline">
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
}
