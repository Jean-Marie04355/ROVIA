import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    const requests = await prisma.breakdownRequest.findMany({
      where: status ? { status } : undefined,
      include: {
        client: {
          include: {
            user: true,
            vehicles: true,
          },
        },
        vehicle: true,
        intervention: {
          include: {
            mechanic: { include: { user: true } },
            quotation: true,
            payment: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: requests });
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
    const { breakdownType, description, latitude, longitude, addressText, vehicleName } = body;

    const session = getSessionFromRequest(request);

    // Retrieve authenticated client profile, or default to first client
    let clientProfile = session?.role === "CLIENT"
      ? await prisma.clientProfile.findFirst({
          where: { userId: session.userId },
          include: { user: true, vehicles: true },
        })
      : await prisma.clientProfile.findFirst({
          include: { user: true, vehicles: true },
        });

    if (!clientProfile) {
      const newUser = await prisma.user.create({
        data: {
          role: "CLIENT",
          phone: "+22997123456",
          phoneVerified: true,
          firstName: "Jean-Marie",
          lastName: "Dossou",
          passwordHash: "secure_pass_123",
          clientProfile: {
            create: {
              address: addressText || "Dantokpa, Cotonou, Bénin",
            },
          },
        },
        include: {
          clientProfile: {
            include: { user: true, vehicles: true },
          },
        },
      });
      clientProfile = newUser.clientProfile;
    }

    if (!clientProfile) {
      return NextResponse.json({ error: "Profil client introuvable." }, { status: 400 });
    }

    // Vehicle
    let vehicle = clientProfile.vehicles?.[0];

    const newRequest = await prisma.breakdownRequest.create({
      data: {
        clientId: clientProfile.id,
        vehicleId: vehicle?.id || null,
        breakdownType: breakdownType || "Panne générale",
        description: description || `Panne signalée pour véhicule : ${vehicleName || "Véhicule"}`,
        latitude: Number(latitude) || 6.3685,
        longitude: Number(longitude) || 2.4332,
        addressText: addressText || "Dantokpa, Cotonou, Bénin",
        status: "SEARCHING",
      },
      include: {
        client: { include: { user: true } },
        vehicle: true,
      },
    });

    return NextResponse.json({ success: true, data: newRequest }, { status: 201 });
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
    const { requestId, status } = body;

    if (!requestId) {
      return NextResponse.json({ error: "requestId requis." }, { status: 400 });
    }

    const updated = await prisma.breakdownRequest.update({
      where: { id: requestId },
      data: { status },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
