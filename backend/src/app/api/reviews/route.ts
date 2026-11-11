import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mechanicId = searchParams.get("mechanicId");

    const reviews = await prisma.review.findMany({
      where: mechanicId ? { mechanicId } : undefined,
      include: {
        client: { include: { user: true } },
        mechanic: { include: { user: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: reviews });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { mechanicId, rating, comment, interventionId } = body;

    // Find default client (Jean-Marie)
    let client = await prisma.clientProfile.findFirst({
      include: { user: true },
    });

    // Find mechanic or default to Mamadou Koné
    let mechanic = await prisma.mechanicProfile.findFirst({
      where: mechanicId ? { id: mechanicId } : { verificationStatus: "APPROVED" },
    });

    if (!mechanic) {
      return NextResponse.json({ error: "Mécanicien introuvable." }, { status: 404 });
    }

    // Find or create intervention for review
    let intId = interventionId;
    if (!intId) {
      const existingIntervention = await prisma.intervention.findFirst({
        where: { mechanicId: mechanic.id, status: "FINISHED" },
        orderBy: { createdAt: "desc" },
      });
      intId = existingIntervention?.id;
    }

    if (!intId) {
      // Create completed stub intervention so review foreign key is satisfied
      const req = await prisma.breakdownRequest.create({
        data: {
          clientId: client?.id || "temp",
          breakdownType: "Dépannage express",
          description: "Intervention rapide",
          latitude: 5.3491,
          longitude: -4.0182,
          status: "COMPLETED",
        },
      });
      const newInt = await prisma.intervention.create({
        data: {
          requestId: req.id,
          mechanicId: mechanic.id,
          status: "FINISHED",
        },
      });
      intId = newInt.id;
    }

    const review = await prisma.review.create({
      data: {
        interventionId: intId,
        clientId: client?.id || "temp",
        mechanicId: mechanic.id,
        rating: Number(rating) || 5,
        comment: comment || "Intervention impeccable et rapide !",
      },
      include: {
        client: { include: { user: true } },
      },
    });

    // Recalculate mechanic rating
    const allReviews = await prisma.review.findMany({
      where: { mechanicId: mechanic.id },
    });
    const avg = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await prisma.mechanicProfile.update({
      where: { id: mechanic.id },
      data: {
        ratingAverage: Number(avg.toFixed(1)),
        ratingCount: allReviews.length,
      },
    });

    return NextResponse.json({ success: true, data: review }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
