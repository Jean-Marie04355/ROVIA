import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Adding Cotonou mechanics to ROVIA SQLite database...");

  // 1. Gaston Dossou - Cotonou Centre (Étoile Rouge / Akpakpa)
  await prisma.user.upsert({
    where: { phone: "+22997123456" },
    update: {
      mechanicProfile: {
        update: {
          isAvailable: true,
          verificationStatus: "APPROVED",
          currentLatitude: 6.3680,
          currentLongitude: 2.4150,
          interventionZone: "Cotonou (Étoile Rouge, Akpakpa, Saint-Michel)",
        },
      },
    },
    create: {
      role: "MECHANIC",
      phone: "+22997123456",
      phoneVerified: true,
      email: "gaston.dossou@rovia.bj",
      passwordHash: "gaston_cotonou_123",
      firstName: "Gaston",
      lastName: "Dossou",
      mechanicProfile: {
        create: {
          businessName: "Atelier Étoile Rouge Dépannage Pro",
          experienceYears: 8,
          specialties: JSON.stringify([
            "Diagnostic électronique OBD",
            "Moteur & Démarrage",
            "Batterie & Alternateur",
            "Climatisation auto",
          ]),
          bio: "Maître artisan mécanicien à Cotonou avec 8 ans d'expérience. Intervention d'urgence avec valise multi-marques et équipement mobile.",
          interventionZone: "Cotonou (Étoile Rouge, Akpakpa, Saint-Michel)",
          isAvailable: true,
          currentLatitude: 6.3680,
          currentLongitude: 2.4150,
          verificationStatus: "APPROVED",
          approvedAt: new Date(),
          ratingAverage: 4.9,
          ratingCount: 247,
          totalInterventions: 247,
        },
      },
    },
  });

  // 2. Sessi Agbessi - Cotonou Ouest (Haie Vive / Fidjrossè / Cadjehoun)
  await prisma.user.upsert({
    where: { phone: "+22996881122" },
    update: {
      mechanicProfile: {
        update: {
          isAvailable: true,
          verificationStatus: "APPROVED",
          currentLatitude: 6.3578,
          currentLongitude: 2.4034,
          interventionZone: "Cotonou (Haie Vive, Fidjrossè, Cadjehoun)",
        },
      },
    },
    create: {
      role: "MECHANIC",
      phone: "+22996881122",
      phoneVerified: true,
      email: "sessi.agbessi@rovia.bj",
      passwordHash: "sessi_cotonou_456",
      firstName: "Sessi",
      lastName: "Agbessi",
      mechanicProfile: {
        create: {
          businessName: "Assistance Express Haie Vive",
          experienceYears: 6,
          specialties: JSON.stringify([
            "Dépannage express batterie",
            "Pneumatique & Crevaison",
            "Freinage & Liaison sol",
            "Assistance 24/7",
          ]),
          bio: "Atelier mobile rapide sur Cotonou littoral. Prise en charge en moins de 10 minutes.",
          interventionZone: "Cotonou (Haie Vive, Fidjrossè, Cadjehoun)",
          isAvailable: true,
          currentLatitude: 6.3578,
          currentLongitude: 2.4034,
          verificationStatus: "APPROVED",
          approvedAt: new Date(),
          ratingAverage: 4.8,
          ratingCount: 185,
          totalInterventions: 185,
        },
      },
    },
  });

  console.log("Cotonou mechanics added successfully!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
