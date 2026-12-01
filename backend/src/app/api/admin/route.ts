import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest, sanitizeUser } from "@/lib/auth";
import { DEFAULT_DIAGNOSTIC_FEES, getPlatformConfig } from "@/lib/config";
import { releaseExpiredSuspensions } from "@/lib/suspensions";

export async function GET(request: Request) {
  try {
    const session = getSessionFromRequest(request);
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé à l'administration." }, { status: 403 });
    }

    await releaseExpiredSuspensions();

    const [mechanics, requests, payments, clients, reviews, complaints, config] = await Promise.all([
      prisma.mechanicProfile.findMany({
        include: {
          user: true,
          documents: true,
          reviews: true,
          verifications: { orderBy: { createdAt: "desc" } },
          interventions: {
            select: {
              id: true,
              status: true,
              payment: {
                select: {
                  amount: true,
                  commissionFee: true,
                  mechanicPayout: true,
                  status: true,
                  paymentMethod: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.breakdownRequest.findMany({
        include: {
          client: { include: { user: true } },
          vehicle: true,
          intervention: {
            include: {
              mechanic: { include: { user: true } },
              payment: true,
              review: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.payment.findMany({
        include: {
          intervention: {
            include: {
              mechanic: { include: { user: true } },
              request: {
                include: {
                  client: { include: { user: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.clientProfile.findMany({
        include: {
          user: true,
          vehicles: true,
          requests: {
            select: { id: true, status: true, createdAt: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.findMany({
        include: {
          client: { include: { user: true } },
          mechanic: { include: { user: true } },
          intervention: { include: { request: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.complaint.findMany({
        include: { user: true },
        orderBy: { createdAt: "desc" },
      }),
      getPlatformConfig(),
    ]);

    const safeMechanics = mechanics.map((m) => ({
      ...m,
      user: m.user ? sanitizeUser(m.user) : null,
    }));

    const safeClients = clients.map((c) => ({
      ...c,
      user: c.user ? sanitizeUser(c.user) : null,
    }));

    const safeComplaints = complaints.map((comp) => ({
      ...comp,
      user: comp.user ? sanitizeUser(comp.user) : null,
    }));

    return NextResponse.json({
      success: true,
      data: safeMechanics, // backwards compatibility
      snapshot: {
        mechanics: safeMechanics,
        requests,
        payments,
        clients: safeClients,
        reviews,
        complaints: safeComplaints,
        config,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = getSessionFromRequest(request);
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé à l'administration." }, { status: 403 });
    }

    const body = await request.json();
    const {
      action,
      mechanicProfileId,
      rejectionReason,
      suspensionType,
      durationValue,
      durationUnit,
      diagnosticFees,
      commissionRate,
      requestId,
      userId,
      isActive,
      documentId,
      docStatus,
      comment,
      complaintId,
      complaintStatus,
      adminNote,
    } = body;

    const adminAccount = await prisma.adminAccount.findFirst({
      where: { userId: session.userId },
    });

    const logAdminActivity = async (actionType: string, targetEntity: string, targetId?: string, details?: string) => {
      if (!adminAccount) return;
      try {
        await prisma.adminActivity.create({
          data: {
            adminId: adminAccount.id,
            actionType,
            targetEntity,
            targetId: targetId || null,
            details: details || null,
          },
        });
      } catch {}
    };

    // 1. GESTION STATUT MÉCANICIEN
    if (
      action === "APPROVE" ||
      action === "REACTIVATE" ||
      action === "REJECT" ||
      action === "DOCUMENTS_REQUIRED" ||
      action === "SUSPEND"
    ) {
      if (!mechanicProfileId) {
        return NextResponse.json({ error: "mechanicProfileId requis." }, { status: 400 });
      }

      const statusMap: Record<string, string> = {
        APPROVE: "APPROVED",
        REACTIVATE: "APPROVED",
        REJECT: "REJECTED",
        DOCUMENTS_REQUIRED: "DOCUMENTS_REQUIRED",
        SUSPEND: "SUSPENDED",
      };
      const newStatus = statusMap[action];
      const existingMech = await prisma.mechanicProfile.findUnique({
        where: { id: mechanicProfileId },
      });

      if (!existingMech) {
        return NextResponse.json({ error: "Mécanicien introuvable." }, { status: 404 });
      }

      let nextSuspensionType: string | null = null;
      let nextSuspendedUntil: Date | null = null;
      let nextSuspensionDurationLabel: string | null = null;

      if (action === "SUSPEND") {
        if (suspensionType === "PERMANENT") {
          nextSuspensionType = "PERMANENT";
          nextSuspendedUntil = null;
          nextSuspensionDurationLabel = "Blocage total (Définitif)";
        } else {
          const parsedVal = Math.max(1, Math.min(365, Math.round(Number(durationValue) || 7)));
          const unit = durationUnit === "MONTHS" ? "MONTHS" : "DAYS";
          const until = new Date();
          if (unit === "MONTHS") {
            until.setMonth(until.getMonth() + parsedVal);
            nextSuspensionDurationLabel = `${parsedVal} mois`;
          } else {
            until.setDate(until.getDate() + parsedVal);
            nextSuspensionDurationLabel = `${parsedVal} ${parsedVal > 1 ? "jours" : "jour"}`;
          }
          nextSuspensionType = "TEMPORARY";
          nextSuspendedUntil = until;
        }
      }

      const resolvedNote =
        action === "APPROVE" || action === "REACTIVATE"
          ? null
          : rejectionReason?.trim() || "Décision administrative.";

      const updated = await prisma.mechanicProfile.update({
        where: { id: mechanicProfileId },
        data: {
          verificationStatus: newStatus,
          rejectionReason: resolvedNote,
          suspensionType: nextSuspensionType,
          suspendedUntil: nextSuspendedUntil,
          suspensionDurationLabel: nextSuspensionDurationLabel,
          approvedAt: action === "APPROVE" || action === "REACTIVATE" ? new Date() : existingMech.approvedAt,
          isAvailable: action === "APPROVE" || action === "REACTIVATE" ? existingMech.isAvailable : false,
        },
        include: { user: true, documents: true },
      });

      if (adminAccount) {
        try {
          const verificationNote =
            action === "SUSPEND"
              ? `[${nextSuspensionDurationLabel}] ${resolvedNote}`
              : action === "REACTIVATE"
              ? "Compte débloqué par l'administration"
              : resolvedNote;
          await prisma.mechanicVerification.create({
            data: {
              mechanicProfileId: existingMech.id,
              reviewedByAdminId: adminAccount.id,
              previousStatus: existingMech.verificationStatus,
              newStatus,
              decisionNote: verificationNote,
            },
          });
        } catch {}
      }

      await logAdminActivity(
        `${action}_MECHANIC`,
        "MechanicProfile",
        mechanicProfileId,
        `${existingMech.verificationStatus} -> ${newStatus}`
      );

      return NextResponse.json({
        success: true,
        message: `Statut mis à jour : ${newStatus}`,
        data: { ...updated, user: updated.user ? sanitizeUser(updated.user) : null },
      });
    }

    // 1B. VALIDATION OU REJET D'UN DOCUMENT INDIVIDUEL AVEC MOTIF
    if (action === "REVIEW_DOCUMENT" && documentId) {
      const nextDocStatus = docStatus === "VALIDATED" ? "VALIDATED" : "REJECTED";
      const existingDoc = await prisma.mechanicDocument.findUnique({
        where: { id: documentId },
      });
      if (!existingDoc) {
        return NextResponse.json({ error: "Document introuvable." }, { status: 404 });
      }

      const updatedDoc = await prisma.mechanicDocument.update({
        where: { id: documentId },
        data: {
          status: nextDocStatus,
          comment:
            nextDocStatus === "REJECTED"
              ? comment?.trim() || "Document illisible ou non conforme. Veuillez le remplacer."
              : comment?.trim() || null,
        },
      });

      if (nextDocStatus === "REJECTED") {
        await prisma.mechanicProfile.update({
          where: { id: existingDoc.mechanicProfileId },
          data: {
            verificationStatus: "DOCUMENTS_REQUIRED",
            isAvailable: false,
            rejectionReason:
              comment?.trim() || `Le document ${existingDoc.type} a été rejeté et doit être remplacé.`,
          },
        });
      }

      await logAdminActivity(
        "REVIEW_DOCUMENT",
        "MechanicDocument",
        documentId,
        `${nextDocStatus}${comment ? ` : ${comment}` : ""}`
      );

      return NextResponse.json({ success: true, data: updatedDoc });
    }

    // 2. MISE À JOUR GRILLE TARIFAIRE DIAGNOSTIC
    if (action === "UPDATE_PRICING") {
      const mergedFees = { ...DEFAULT_DIAGNOSTIC_FEES, ...(diagnosticFees || {}) };
      const existing = await getPlatformConfig();
      const updated = await prisma.platformConfig.upsert({
        where: { id: "default" },
        update: { diagnosticFees: JSON.stringify(mergedFees) },
        create: {
          id: "default",
          commissionRate: existing.commissionRate,
          diagnosticFees: JSON.stringify(mergedFees),
        },
      });
      await logAdminActivity("UPDATE_PRICING", "PlatformConfig", "default", JSON.stringify(mergedFees));
      return NextResponse.json({
        success: true,
        data: { commissionRate: updated.commissionRate, diagnosticFees: mergedFees },
      });
    }

    // 3. MISE À JOUR TAUX DE COMMISSION
    if (action === "UPDATE_COMMISSION") {
      const rate = Math.max(0, Math.min(50, Number(commissionRate)));
      const existing = await getPlatformConfig();
      const updated = await prisma.platformConfig.upsert({
        where: { id: "default" },
        update: { commissionRate: rate },
        create: {
          id: "default",
          commissionRate: rate,
          diagnosticFees: JSON.stringify(existing.diagnosticFees),
        },
      });
      await logAdminActivity("UPDATE_COMMISSION", "PlatformConfig", "default", `${rate}%`);
      return NextResponse.json({
        success: true,
        data: { commissionRate: updated.commissionRate },
      });
    }

    // 4. LIBÉRER OU ANNULER UNE DEMANDE / INTERVENTION
    if (action === "CANCEL_REQUEST" && requestId) {
      await prisma.breakdownRequest.update({
        where: { id: requestId },
        data: { status: "CANCELLED" },
      });
      await prisma.intervention.updateMany({
        where: { requestId },
        data: { status: "CANCELLED" },
      });
      await logAdminActivity("CANCEL_REQUEST", "BreakdownRequest", requestId);
      return NextResponse.json({ success: true });
    }

    if (action === "RELEASE_REQUEST" && requestId) {
      await prisma.intervention.deleteMany({ where: { requestId } });
      await prisma.breakdownRequest.update({
        where: { id: requestId },
        data: { status: "SEARCHING" },
      });
      await logAdminActivity("RELEASE_REQUEST", "BreakdownRequest", requestId);
      return NextResponse.json({ success: true });
    }

    // 5. ACTIVER / SUSPENDRE UN COMPTE CLIENT
    if (action === "TOGGLE_CLIENT_ACTIVE" && userId) {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { isActive: Boolean(isActive) },
      });
      await logAdminActivity(
        isActive ? "ACTIVATE_CLIENT" : "SUSPEND_CLIENT",
        "User",
        userId
      );
      return NextResponse.json({ success: true, data: sanitizeUser(updated) });
    }

    // 6. TRAITER UNE RÉCLAMATION
    if (action === "UPDATE_COMPLAINT" && complaintId) {
      const updated = await prisma.complaint.update({
        where: { id: complaintId },
        data: {
          status: complaintStatus || "RESOLVED",
          adminNote: adminNote !== undefined ? adminNote : undefined,
        },
      });
      await logAdminActivity("UPDATE_COMPLAINT", "Complaint", complaintId, complaintStatus);
      return NextResponse.json({ success: true, data: updated });
    }

    return NextResponse.json({ error: "Action administrative inconnue." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
