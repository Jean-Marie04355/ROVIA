import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
    const { requestId, mechanicId } = body;

    // Get mechanic or default to Mamadou Koné
    let mechanic = await prisma.mechanicProfile.findFirst({
      where: mechanicId ? { id: mechanicId } : { verificationStatus: "APPROVED" },
    });

    if (!mechanic) {
      return NextResponse.json({ error: "Mécanicien introuvable." }, { status: 404 });
    }

    // Check request
    const bdRequest = await prisma.breakdownRequest.findUnique({
      where: { id: requestId },
    });

    if (!bdRequest) {
      return NextResponse.json({ error: "Demande introuvable." }, { status: 404 });
    }

    // Update request status to ACCEPTED
    await prisma.breakdownRequest.update({
      where: { id: requestId },
      data: { status: "ACCEPTED" },
    });

    // Create real intervention
    const intervention = await prisma.intervention.create({
      data: {
        requestId,
        mechanicId: mechanic.id,
        status: "EN_ROUTE",
        mechanicLat: 5.3484,
        mechanicLng: -4.0156,
        estimatedMinutes: 4,
        quotation: {
          create: {
            mechanicId: mechanic.id,
            diagnosticFee: 5000,
            repairFee: 15000,
            partsFee: 30000,
            totalAmount: 50000,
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

// Update status step & payments
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { interventionId, status, step, quoteAmount, completePayment, paymentMethod } = body;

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

    // If quotation amount updated
    if (quoteAmount && intervention.quotation) {
      await prisma.quotation.update({
        where: { id: intervention.quotation.id },
        data: {
          totalAmount: Number(quoteAmount),
          status: "ACCEPTED",
        },
      });
    }

    // If completed, register payment & update mechanic counters
    if (nextStatus === "FINISHED" || completePayment) {
      const amount = quoteAmount || intervention.quotation?.totalAmount || 50000;
      const commissionRate = 0.15;
      const commissionFee = amount * commissionRate;
      const mechanicPayout = amount - commissionFee;

      await prisma.payment.upsert({
        where: { interventionId },
        update: {
          status: "COMPLETED",
          amount,
          commissionFee,
          mechanicPayout,
        },
        create: {
          interventionId,
          amount,
          paymentMethod: paymentMethod || "WAVE",
          status: "COMPLETED",
          commissionRate,
          commissionFee,
          mechanicPayout,
          transactionRef: `ROV-${Date.now().toString().slice(-6)}`,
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
        completedAt: nextStatus === "FINISHED" ? new Date() : undefined,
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
