import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone") || "+2250748921100";

    const client = await prisma.clientProfile.findFirst({
      where: {
        user: { phone },
      },
      include: {
        user: true,
        vehicles: { orderBy: { createdAt: "desc" } },
        requests: {
          include: {
            vehicle: true,
            intervention: {
              include: {
                mechanic: { include: { user: true } },
                quotation: true,
                payment: true,
                review: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
        reviews: {
          include: {
            mechanic: { include: { user: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!client) {
      return NextResponse.json({ error: "Profil client introuvable." }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: client });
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
    const { clientId, address, phone } = body;

    const client = await prisma.clientProfile.findFirst({
      where: clientId ? { id: clientId } : { user: { phone: phone || "+2250748921100" } },
    });

    if (!client) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const updated = await prisma.clientProfile.update({
      where: { id: client.id },
      data: {
        address: address || client.address,
      },
      include: { user: true, vehicles: true },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
