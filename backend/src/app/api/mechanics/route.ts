import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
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
    const body = await request.json();
    const { mechanicId, isAvailable, currentLatitude, currentLongitude } = body;

    let mechanic = mechanicId
      ? await prisma.mechanicProfile.findUnique({ where: { id: mechanicId } })
      : null;

    if (!mechanic) {
      mechanic = await prisma.mechanicProfile.findFirst({
        where: { verificationStatus: "APPROVED" },
      });
    }

    if (!mechanic) {
      return NextResponse.json({ error: "Mécanicien non trouvé." }, { status: 404 });
    }

    const updated = await prisma.mechanicProfile.update({
      where: { id: mechanic.id },
      data: {
        isAvailable: isAvailable !== undefined ? isAvailable : mechanic.isAvailable,
        currentLatitude: currentLatitude !== undefined ? Number(currentLatitude) : mechanic.currentLatitude,
        currentLongitude: currentLongitude !== undefined ? Number(currentLongitude) : mechanic.currentLongitude,
        lastLocationUpdate: new Date(),
      },
      include: { user: true },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
