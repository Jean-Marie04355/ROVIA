import { prisma } from "@/lib/prisma";

export const DEFAULT_DIAGNOSTIC_FEES: Record<string, number> = {
  moto: 1500,
  voiture: 3000,
  camion: 5000,
  tracteur: 5000,
  chantier: 7000,
  generateur: 2500,
  autre: 2000,
};

export async function getPlatformConfig() {
  let row = await prisma.platformConfig.findUnique({ where: { id: "default" } });
  if (!row) {
    row = await prisma.platformConfig.create({
      data: {
        id: "default",
        commissionRate: 15,
        diagnosticFees: JSON.stringify(DEFAULT_DIAGNOSTIC_FEES),
      },
    });
  }

  let parsedFees = { ...DEFAULT_DIAGNOSTIC_FEES };
  try {
    parsedFees = { ...DEFAULT_DIAGNOSTIC_FEES, ...JSON.parse(row.diagnosticFees) };
  } catch {}

  return {
    commissionRate: row.commissionRate,
    diagnosticFees: parsedFees,
    updatedAt: row.updatedAt,
  };
}
