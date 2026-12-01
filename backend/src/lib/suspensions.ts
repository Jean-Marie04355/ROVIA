import { prisma } from "@/lib/prisma";

/**
 * Déverrouille automatiquement tout compte mécanicien suspendu temporairement
 * dont la date de fin (suspendedUntil) est dépassée, sans intervention Admin.
 */
export async function releaseExpiredSuspensions() {
  try {
    await prisma.mechanicProfile.updateMany({
      where: {
        verificationStatus: "SUSPENDED",
        suspensionType: "TEMPORARY",
        suspendedUntil: { lte: new Date() },
      },
      data: {
        verificationStatus: "APPROVED",
        suspensionType: null,
        suspendedUntil: null,
        suspensionDurationLabel: null,
        rejectionReason: null,
      },
    });
  } catch (e) {
    console.warn("releaseExpiredSuspensions error:", e);
  }
}
