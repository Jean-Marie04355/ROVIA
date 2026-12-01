import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const session = getSessionFromRequest(request);
    const { searchParams } = new URL(request.url);
    const phoneParam = searchParams.get("phone");

    const client = session?.role === "CLIENT"
      ? await prisma.clientProfile.findFirst({
          where: { userId: session.userId },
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
        })
      : await prisma.clientProfile.findFirst({
          where: phoneParam ? { user: { phone: phoneParam } } : undefined,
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
    const session = getSessionFromRequest(request);
    const body = await request.json();
    const { clientId, address, phone, firstName, lastName, email } = body;

    const client = session?.role === "CLIENT"
      ? await prisma.clientProfile.findFirst({ where: { userId: session.userId } })
      : await prisma.clientProfile.findFirst({
          where: clientId ? { id: clientId } : { user: { phone: phone || "+2250748921100" } },
        });

    if (!client) {
      return NextResponse.json({ error: "Client introuvable." }, { status: 404 });
    }

    const updated = await prisma.clientProfile.update({
      where: { id: client.id },
      data: {
        address: address || client.address,
        user:
          firstName || lastName || phone || email !== undefined
            ? {
                update: {
                  ...(firstName ? { firstName } : {}),
                  ...(lastName ? { lastName } : {}),
                  ...(phone ? { phone } : {}),
                  ...(email !== undefined ? { email: email || null } : {}),
                },
              }
            : undefined,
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
