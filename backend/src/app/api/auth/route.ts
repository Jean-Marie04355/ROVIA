import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Authentification & Gestion des 3 rôles (CLIENT, MECHANIC, ADMIN)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, role, phone, email, password, firstName, lastName, specialties, experienceYears, interventionZone } = body;

    if (action === "REGISTER_CLIENT") {
      if (!phone || !password || !firstName || !lastName) {
        return NextResponse.json({ error: "Champs obligatoires manquants." }, { status: 400 });
      }

      const user = await prisma.user.create({
        data: {
          role: "CLIENT",
          phone,
          phoneVerified: true,
          email: email || null,
          passwordHash: password, // In production: hash with bcrypt
          firstName,
          lastName,
          clientProfile: {
            create: {},
          },
        },
        include: { clientProfile: true },
      });

      return NextResponse.json({ success: true, data: user });
    }

    if (action === "REGISTER_MECHANIC") {
      if (!phone || !password || !firstName || !lastName || !email) {
        return NextResponse.json({ error: "Champs obligatoires manquants." }, { status: 400 });
      }

      // Mandatory initial status: PENDING
      const user = await prisma.user.create({
        data: {
          role: "MECHANIC",
          phone,
          email,
          passwordHash: password,
          firstName,
          lastName,
          mechanicProfile: {
            create: {
              specialties: JSON.stringify(specialties || []),
              experienceYears: Number(experienceYears) || 0,
              interventionZone: interventionZone || "Abidjan",
              verificationStatus: "PENDING", // Strict admin approval required
              isAvailable: false, // Locked until approved
            },
          },
        },
        include: { mechanicProfile: true },
      });

      return NextResponse.json({
        success: true,
        message: "Compte créé en attente de validation administrative.",
        data: user,
      });
    }

    // Default LOGIN
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ phone: phone || "" }, { email: email || "" }],
      },
      include: { clientProfile: true, mechanicProfile: true, adminAccount: true },
    });

    if (!existingUser) {
      return NextResponse.json({ error: "Utilisateur non trouvé." }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: existingUser });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
