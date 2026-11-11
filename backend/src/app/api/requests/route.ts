import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const requests = await prisma.breakdownRequest.findMany({
      include: {
        client: { include: { user: true } },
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
    const { clientId, breakdownType, description, latitude, longitude, addressText } = body;

    const newRequest = await prisma.breakdownRequest.create({
      data: {
        clientId,
        breakdownType,
        description: description || "Demande d'intervention d'urgence",
        latitude: Number(latitude) || 5.3484,
        longitude: Number(longitude) || -4.0156,
        addressText: addressText || "Abidjan, Côte d'Ivoire",
        status: "SEARCHING",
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
