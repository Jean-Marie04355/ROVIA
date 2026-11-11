import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding ROVIA real SQLite database...");

  // 1. Create or update Client: Jean-Marie Kouassi
  const clientUser = await prisma.user.upsert({
    where: { phone: "+2250748921100" },
    update: {},
    create: {
      role: "CLIENT",
      phone: "+2250748921100",
      phoneVerified: true,
      email: "jeanmarie@rovia.local",
      passwordHash: "secure_pass_123",
      firstName: "Jean-Marie",
      lastName: "Kouassi",
      clientProfile: {
        create: {
          address: "Cocody Riviera Golf, Bd Mitterrand, Abidjan",
          vehicles: {
            create: [
              {
                brand: "Toyota",
                model: "Corolla",
                plateNumber: "CI-5491-EF",
                type: "Voiture",
                year: 2022,
              },
              {
                brand: "Peugeot",
                model: "3008",
                plateNumber: "CI-9821-AB",
                type: "SUV",
                year: 2021,
              },
              {
                brand: "Yamaha",
                model: "NMAX 155",
                plateNumber: "CI-1123-M",
                type: "Moto",
                year: 2023,
              },
            ],
          },
        },
      },
    },
    include: { clientProfile: { include: { vehicles: true } } },
  });

  console.log("Client created:", clientUser.firstName, clientUser.lastName);

  // 2. Create or update Mechanic Pro: Mamadou Koné (Approved by Admin)
  const mechanicUser = await prisma.user.upsert({
    where: { phone: "+2250712345678" },
    update: {
      mechanicProfile: {
        update: {
          isAvailable: true,
          verificationStatus: "APPROVED",
        },
      },
    },
    create: {
      role: "MECHANIC",
      phone: "+2250712345678",
      phoneVerified: true,
      email: "mamadou.kone@atelier-pro.ci",
      passwordHash: "mecanicien_secret_pro",
      firstName: "Mamadou",
      lastName: "Koné",
      mechanicProfile: {
        create: {
          businessName: "Atelier Koné Dépannage Pro",
          experienceYears: 7,
          specialties: JSON.stringify([
            "Diagnostic valise & OBD",
            "Moteur thermique",
            "Batterie & Allumage",
            "Électricité auto",
          ]),
          bio: "Artisan mécanicien certifié avec 7 ans d'expérience. Équipé de valise multimarques et booster haute puissance.",
          interventionZone: "Abidjan (Cocody, Plateau, Marcory)",
          isAvailable: true,
          currentLatitude: 5.3484,
          currentLongitude: -4.0156,
          verificationStatus: "APPROVED",
          approvedAt: new Date(),
          ratingAverage: 4.9,
          ratingCount: 312,
          totalInterventions: 312,
          documents: {
            create: [
              {
                type: "ID_CARD",
                fileName: "cni_mamadou_kone_certifiee.pdf",
                fileUrl: "/docs/cni_mamadou_kone.pdf",
                status: "VALIDATED",
              },
              {
                type: "BUSINESS_LICENSE",
                fileName: "attestation_qualification_artisan_2024.pdf",
                fileUrl: "/docs/attestation_qualification.pdf",
                status: "VALIDATED",
              },
            ],
          },
        },
      },
    },
    include: { mechanicProfile: true },
  });

  console.log("Mechanic created:", mechanicUser.firstName, mechanicUser.lastName);

  // 3. Create second Mechanic Pro: Ali Traoré
  const mechanic2 = await prisma.user.upsert({
    where: { phone: "+2250599887766" },
    update: {},
    create: {
      role: "MECHANIC",
      phone: "+2250599887766",
      phoneVerified: true,
      email: "ali.traore@assistance.ci",
      passwordHash: "ali_secret_123",
      firstName: "Ali",
      lastName: "Traoré",
      mechanicProfile: {
        create: {
          businessName: "Traoré Assistance Rapide",
          experienceYears: 5,
          specialties: JSON.stringify(["Pneumatique", "Freinage & Suspension", "Dépannage 24/7"]),
          interventionZone: "Abidjan (Marcory, Treichville, Koumassi)",
          isAvailable: true,
          verificationStatus: "APPROVED",
          ratingAverage: 4.8,
          ratingCount: 198,
          totalInterventions: 198,
        },
      },
    },
  });

  // 4. Create sample real breakdown requests in the database
  const vehicleId = clientUser.clientProfile?.vehicles[0]?.id;
  const clientId = clientUser.clientProfile?.id;

  if (clientId) {
    const existingReq = await prisma.breakdownRequest.findFirst({
      where: { clientId },
    });

    if (!existingReq) {
      const newReq = await prisma.breakdownRequest.create({
        data: {
          clientId,
          vehicleId,
          breakdownType: "Batterie à plat & Démarrage",
          description: "Le véhicule ne démarre plus après un arrêt de 2 heures. Démarreur clique.",
          latitude: 5.3491,
          longitude: -4.0182,
          addressText: "Cocody Riviera Golf, Carrefour Mitterrand, Abidjan",
          status: "SEARCHING",
        },
      });
      console.log("Breakdown request created:", newReq.id);
    }
  }

  console.log("Seeding finished successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
