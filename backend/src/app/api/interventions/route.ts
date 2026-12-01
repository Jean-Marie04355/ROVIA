import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET() {
  try {
    const interventions = await prisma.intervention.findMany({
      include: {
        request: {
          include: {
            client: { include: { user: true } },
            vehicle: true,
          },
        },
        mechanic: { include: { user: true } },
        quotation: true,
        payment: true,
        review: true,
      },
      orderBy: { startedAt: "desc" },
    });

    return NextResponse.json({ success: true, data: interventions });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

// Mechanic accepts request -> Creates real Intervention in SQLite
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { requestId, mechanicId, diagnosticFee = 3000, travelFee = 0 } = body;

    const session = getSessionFromRequest(request);

    // Get authenticated mechanic, or requested mechanicId, or default to first approved
    let mechanic = session?.role === "MECHANIC"
      ? await prisma.mechanicProfile.findFirst({ where: { userId: session.userId } })
      : null;

    if (!mechanic && mechanicId) {
      mechanic = await prisma.mechanicProfile.findUnique({ where: { id: mechanicId } });
    }

    if (!mechanic) {
      mechanic = await prisma.mechanicProfile.findFirst({
        where: { verificationStatus: "APPROVED" },
      });
    }

    if (!mechanic) {
      return NextResponse.json({ error: "Mécanicien introuvable." }, { status: 404 });
    }

    // Check request
    const bdRequest = await prisma.breakdownRequest.findUnique({
      where: { id: requestId },
      include: { intervention: true },
    });

    if (!bdRequest) {
      return NextResponse.json({ error: "Demande introuvable." }, { status: 404 });
    }

    // RÈGLE DISPATCH UBER/YANGO : Si la demande est déjà acceptée par un autre mécanicien, personne d'autre ne peut la prendre !
    if (bdRequest.status === "ACCEPTED" || bdRequest.intervention) {
      return NextResponse.json({ 
        error: "Cette intervention a déjà été acceptée par un autre dépanneur disponible.",
        alreadyTaken: true 
      }, { status: 409 });
    }

    // Update request status to ACCEPTED
    await prisma.breakdownRequest.update({
      where: { id: requestId },
      data: { status: "ACCEPTED" },
    });

    // Create real intervention with initial diagnostic + travel fees
    const initialTotal = Number(diagnosticFee) + Number(travelFee);

    const intervention = await prisma.intervention.create({
      data: {
        requestId,
        mechanicId: mechanic.id,
        status: "EN_ROUTE",
        mechanicLat: mechanic.currentLatitude || 6.3578,
        mechanicLng: mechanic.currentLongitude || 2.4034,
        estimatedMinutes: 5,
        quotation: {
          create: {
            mechanicId: mechanic.id,
            diagnosticFee: Number(diagnosticFee),
            repairFee: 0,
            partsFee: 0,
            totalAmount: initialTotal,
            status: "PENDING",
          },
        },
      },
      include: {
        request: { include: { client: { include: { user: true } } } },
        mechanic: { include: { user: true } },
        quotation: true,
      },
    });

    return NextResponse.json({ success: true, data: intervention }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

// Update status step, quotations & payments
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const {
      interventionId,
      status,
      step,
      diagnosticFee,
      repairFee,
      partsFee,
      quoteAmount,
      quoteStatus,
      rejectionReason,
      completePayment,
      paymentMethod,
    } = body;

    let nextStatus = status;
    if (step === 1) nextStatus = "EN_ROUTE";
    if (step === 2) nextStatus = "ARRIVED";
    if (step === 3) nextStatus = "DIAGNOSING";
    if (step === 4) nextStatus = "REPAIRING";
    if (step === 5) nextStatus = "FINISHED";

    const intervention = await prisma.intervention.findUnique({
      where: { id: interventionId },
      include: { quotation: true, request: true, mechanic: true },
    });

    if (!intervention) {
      return NextResponse.json({ error: "Intervention introuvable." }, { status: 404 });
    }

    // Update or create quotation
    if (intervention.quotation) {
      const updatedTotal = quoteAmount
        ? Number(quoteAmount)
        : (diagnosticFee ? Number(diagnosticFee) : intervention.quotation.diagnosticFee) +
          (repairFee ? Number(repairFee) : intervention.quotation.repairFee) +
          (partsFee ? Number(partsFee) : intervention.quotation.partsFee);

      await prisma.quotation.update({
        where: { id: intervention.quotation.id },
        data: {
          diagnosticFee: diagnosticFee !== undefined ? Number(diagnosticFee) : undefined,
          repairFee: repairFee !== undefined ? Number(repairFee) : undefined,
          partsFee: partsFee !== undefined ? Number(partsFee) : undefined,
          totalAmount: updatedTotal,
          status: quoteStatus || (quoteAmount ? "ACCEPTED" : undefined),
          rejectedReason: rejectionReason !== undefined ? rejectionReason : undefined,
        },
      });
    }

    // If completed or refused (payment of diag + travel only), register payment
    if (nextStatus === "FINISHED" || completePayment || quoteStatus === "REJECTED") {
      const finalAmount = quoteAmount || intervention.quotation?.totalAmount || 3800;
      const commissionRate = 0.15; // 15% ROVIA commission
      const commissionFee = Math.round(finalAmount * commissionRate);
      const mechanicPayout = finalAmount - commissionFee;
      const txRef = `ROV-${Date.now().toString().slice(-6)}`;

      await prisma.payment.upsert({
        where: { interventionId },
        update: {
          status: "COMPLETED",
          amount: finalAmount,
          commissionFee,
          mechanicPayout,
          paymentMethod: paymentMethod || "MTN_MOMO",
        },
        create: {
          interventionId,
          amount: finalAmount,
          paymentMethod: paymentMethod || "MTN_MOMO",
          status: "COMPLETED",
          commissionRate,
          commissionFee,
          mechanicPayout,
          transactionRef: txRef,
        },
      });

      // Update mechanic profile stats
      await prisma.mechanicProfile.update({
        where: { id: intervention.mechanicId },
        data: {
          totalInterventions: { increment: 1 },
        },
      });

      // Update request to COMPLETED
      await prisma.breakdownRequest.update({
        where: { id: intervention.requestId },
        data: { status: "COMPLETED" },
      });
    }

    const updated = await prisma.intervention.update({
      where: { id: interventionId },
      data: {
        status: nextStatus || intervention.status,
        arrivedAt: nextStatus === "ARRIVED" ? new Date() : undefined,
        completedAt: nextStatus === "FINISHED" || quoteStatus === "REJECTED" ? new Date() : undefined,
      },
      include: {
        request: { include: { client: { include: { user: true } } } },
        mechanic: { include: { user: true } },
        quotation: true,
        payment: true,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

// Rejeter ou annuler une mission par le mécanicien -> Libère la demande et la remet en diffusion ("SEARCHING") pour les autres !
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const interventionId = searchParams.get("interventionId");
    const requestId = searchParams.get("requestId");

    let targetIntervention = null;
    if (interventionId) {
      targetIntervention = await prisma.intervention.findUnique({
        where: { id: interventionId },
        include: { request: true },
      });
    } else if (requestId) {
      targetIntervention = await prisma.intervention.findUnique({
        where: { requestId },
        include: { request: true },
      });
    }

    if (!targetIntervention) {
      return NextResponse.json({ error: "Intervention introuvable." }, { status: 404 });
    }

    const reqId = targetIntervention.requestId;

    // Supprimer l'intervention
    await prisma.intervention.delete({
      where: { id: targetIntervention.id },
    });

    // Remettre la demande en SEARCHING pour que tous les autres dépanneurs puissent la reprendre !
    await prisma.breakdownRequest.update({
      where: { id: reqId },
      data: { status: "SEARCHING" },
    });

    return NextResponse.json({
      success: true,
      message: "Mission rejetée. La demande est de nouveau diffusée à tous les dépanneurs disponibles.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
