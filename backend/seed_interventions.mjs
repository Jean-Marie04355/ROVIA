import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding real interventions, payments and reviews...");

  // Find mechanic Mamadou Koné
  const mechanic = await prisma.mechanicProfile.findFirst({
    where: { user: { phone: "+2250712345678" } },
    include: { user: true },
  });

  if (!mechanic) {
    console.error("Mamadou Koné not found");
    return;
  }

  // Find client Jean-Marie
  const client = await prisma.clientProfile.findFirst({
    where: { user: { phone: "+2250748921100" } },
    include: { user: true, vehicles: true },
  });

  if (!client) {
    console.error("Jean-Marie not found");
    return;
  }

  const vehicle = client.vehicles[0];

  // 1. Completed intervention 1
  const req1 = await prisma.breakdownRequest.create({
    data: {
      clientId: client.id,
      vehicleId: vehicle?.id,
      breakdownType: "Diagnostic valise & Remplacement courroie",
      description: "Bruit suspect dans le compartiment moteur et voyant allumé.",
      latitude: 5.3491,
      longitude: -4.0182,
      addressText: "Cocody Riviera Golf, Bd Mitterrand, Abidjan",
      status: "COMPLETED",
    },
  });

  const int1 = await prisma.intervention.create({
    data: {
      requestId: req1.id,
      mechanicId: mechanic.id,
      status: "FINISHED",
      startedAt: new Date(Date.now() - 4 * 3600 * 1000),
      arrivedAt: new Date(Date.now() - 3.8 * 3600 * 1000),
      completedAt: new Date(Date.now() - 3 * 3600 * 1000),
      quotation: {
        create: {
          mechanicId: mechanic.id,
          diagnosticFee: 5000,
          repairFee: 15000,
          partsFee: 15000,
          totalAmount: 35000,
          status: "ACCEPTED",
        },
      },
      payment: {
        create: {
          amount: 35000,
          paymentMethod: "WAVE",
          status: "COMPLETED",
          commissionRate: 0.15,
          commissionFee: 5250,
          mechanicPayout: 29750,
          transactionRef: "ROV-WV-892144",
        },
      },
      review: {
        create: {
          clientId: client.id,
          mechanicId: mechanic.id,
          rating: 5,
          comment: "Arrivé en 5 minutes chrono à Cocody. Très professionnel, valise de diag immédiate !",
        },
      },
    },
  });

  // 2. Completed intervention 2
  const req2 = await prisma.breakdownRequest.create({
    data: {
      clientId: client.id,
      vehicleId: vehicle?.id,
      breakdownType: "Booster de démarrage & Test batterie",
      description: "Batterie à plat suite à oubli des feux de croisement.",
      latitude: 5.352,
      longitude: -4.012,
      addressText: "Cocody Danga, Carrefour La Rotonde",
      status: "COMPLETED",
    },
  });

  const int2 = await prisma.intervention.create({
    data: {
      requestId: req2.id,
      mechanicId: mechanic.id,
      status: "FINISHED",
      startedAt: new Date(Date.now() - 24 * 3600 * 1000),
      arrivedAt: new Date(Date.now() - 23.8 * 3600 * 1000),
      completedAt: new Date(Date.now() - 23.2 * 3600 * 1000),
      quotation: {
        create: {
          mechanicId: mechanic.id,
          diagnosticFee: 5000,
          repairFee: 10000,
          partsFee: 0,
          totalAmount: 15000,
          status: "ACCEPTED",
        },
      },
      payment: {
        create: {
          amount: 15000,
          paymentMethod: "ORANGE_MONEY",
          status: "COMPLETED",
          commissionRate: 0.15,
          commissionFee: 2250,
          mechanicPayout: 12750,
          transactionRef: "ROV-OM-551920",
        },
      },
      review: {
        create: {
          clientId: client.id,
          mechanicId: mechanic.id,
          rating: 5,
          comment: "Intervention rapide et courtoise. Ma voiture a redémarré au quart de tour.",
        },
      },
    },
  });

  // 3. Make sure there is 1 active pending breakdown request in SEARCHING state
  const pendingReq = await prisma.breakdownRequest.create({
    data: {
      clientId: client.id,
      vehicleId: client.vehicles[1]?.id || vehicle?.id,
      breakdownType: "Batterie déchargée & Panne allumage",
      description: "Le démarreur clique mais le moteur thermique ne tourne pas. Besoin d'un booster.",
      latitude: 5.3484,
      longitude: -4.0156,
      addressText: "Cocody Riviera Golf, Carrefour Mitterrand, Abidjan",
      status: "SEARCHING",
    },
  });

  console.log("Seeded successfully:", {
    int1: int1.id,
    int2: int2.id,
    pendingReq: pendingReq.id,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
