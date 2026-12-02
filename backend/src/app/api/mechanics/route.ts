import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest } from "@/lib/auth";
import { releaseExpiredSuspensions } from "@/lib/suspensions";

export async function GET(request: Request) {
  try {
    await releaseExpiredSuspensions();
    const { searchParams } = new URL(request.url);
    const approvedOnly = searchParams.get("approved") !== "false";

    const mechanics = await prisma.mechanicProfile.findMany({
      where: approvedOnly ? { verificationStatus: "APPROVED" } : undefined,
      include: {
        user: true,
        documents: true,
        reviews: { take: 5, orderBy: { createdAt: "desc" } },
      },
      orderBy: { ratingAverage: "desc" },
    });

    return NextResponse.json({ success: true, data: mechanics });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = getSessionFromRequest(request);
    const body = await request.json();
    const { mechanicId, isAvailable, currentLatitude, currentLongitude } = body;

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
      return NextResponse.json({ error: "Mécanicien non trouvé." }, { status: 404 });
    }

    // Seuls les mécaniciens approuvés peuvent apparaître en ligne
    const nextAvailability =
      mechanic.verificationStatus !== "APPROVED"
        ? false
        : isAvailable !== undefined
        ? isAvailable
        : mechanic.isAvailable;

    const updated = await prisma.mechanicProfile.update({
      where: { id: mechanic.id },
      data: {
        isAvailable: nextAvailability,
        currentLatitude: currentLatitude !== undefined ? Number(currentLatitude) : mechanic.currentLatitude,
        currentLongitude: currentLongitude !== undefined ? Number(currentLongitude) : mechanic.currentLongitude,
        lastLocationUpdate: new Date(),
      },
      include: { user: true },
    });

    if (currentLatitude !== undefined && currentLongitude !== undefined) {
      await prisma.intervention.updateMany({
        where: {
          mechanicId: mechanic.id,
          status: "EN_ROUTE",
        },
        data: {
          mechanicLat: Number(currentLatitude),
          mechanicLng: Number(currentLongitude),
        },
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
