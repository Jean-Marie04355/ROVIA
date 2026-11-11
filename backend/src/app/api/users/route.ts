import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        clientProfile: true,
        mechanicProfile: true,
      },
    });
    return NextResponse.json({ success: true, data: users });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erreur lors de la récupération des utilisateurs",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, firstName, lastName, phone, password, role } = body;

    if (!phone || !firstName || !lastName) {
      return NextResponse.json(
        { success: false, error: "Les champs 'phone', 'firstName' et 'lastName' sont requis." },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: {
        phone,
        email: email || null,
        firstName,
        lastName,
        passwordHash: password || "temp_secret_123",
        role: role || "CLIENT",
      },
    });

    return NextResponse.json({ success: true, data: user }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erreur lors de la création de l'utilisateur",
      },
      { status: 500 }
    );
  }
}
