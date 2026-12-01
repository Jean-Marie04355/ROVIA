import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  attachSessionCookie,
  buildPhoneCandidates,
  clearSessionCookie,
  getSessionFromRequest,
  hashPassword,
  normalizePhone,
  sanitizeUser,
  verifyPassword,
} from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const session = getSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ success: false, authenticated: false, user: null }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      include: {
        clientProfile: {
          include: { vehicles: { orderBy: { createdAt: "desc" } } },
        },
        mechanicProfile: {
          include: { documents: true },
        },
        adminAccount: true,
      },
    });

    if (!user || !user.isActive) {
      const res = NextResponse.json({ success: false, authenticated: false, user: null }, { status: 401 });
      return clearSessionCookie(res);
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      user: sanitizeUser(user),
    });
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
    const {
      action,
      role,
      identifier,
      phone,
      email,
      password,
      firstName,
      lastName,
      businessName,
      specialties,
      experienceYears,
      interventionZone,
      documents,
    } = body;

    if (action === "LOGOUT") {
      const res = NextResponse.json({ success: true });
      return clearSessionCookie(res);
    }

    if (action === "REGISTER_CLIENT") {
      const cleanPhone = normalizePhone(phone || "");
      const cleanEmail = email?.trim() ? email.trim().toLowerCase() : null;

      if (!cleanPhone || !password || !firstName?.trim() || !lastName?.trim()) {
        return NextResponse.json(
          { error: "Prénom, nom, téléphone et mot de passe sont obligatoires." },
          { status: 400 }
        );
      }

      if (password.length < 6) {
        return NextResponse.json(
          { error: "Le mot de passe doit contenir au moins 6 caractères." },
          { status: 400 }
        );
      }

      const phoneCandidates = buildPhoneCandidates(cleanPhone);
      const existingPhone = await prisma.user.findFirst({
        where: { phone: { in: phoneCandidates } },
      });
      if (existingPhone) {
        return NextResponse.json(
          { error: "Ce numéro de téléphone est déjà enregistré sur ROVIA." },
          { status: 409 }
        );
      }

      if (cleanEmail) {
        const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
        if (existingEmail) {
          return NextResponse.json(
            { error: "Cette adresse e-mail est déjà utilisée." },
            { status: 409 }
          );
        }
      }

      const user = await prisma.user.create({
        data: {
          role: "CLIENT",
          phone: cleanPhone,
          phoneVerified: true,
          email: cleanEmail,
          passwordHash: hashPassword(password),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          clientProfile: {
            create: {
              address: "Cotonou, Bénin",
            },
          },
        },
        include: {
          clientProfile: { include: { vehicles: true } },
        },
      });

      const res = NextResponse.json({ success: true, user: sanitizeUser(user) }, { status: 201 });
      return attachSessionCookie(res, user.id, "CLIENT");
    }

    if (action === "REGISTER_MECHANIC") {
      const cleanPhone = normalizePhone(phone || "");
      const cleanEmail = email?.trim() ? email.trim().toLowerCase() : null;

      if (!cleanPhone || !password || !firstName?.trim() || !lastName?.trim()) {
        return NextResponse.json(
          { error: "Prénom, nom, téléphone et mot de passe sont obligatoires." },
          { status: 400 }
        );
      }

      if (password.length < 6) {
        return NextResponse.json(
          { error: "Le mot de passe doit contenir au moins 6 caractères." },
          { status: 400 }
        );
      }

      const phoneCandidates = buildPhoneCandidates(cleanPhone);
      const existingPhone = await prisma.user.findFirst({
        where: { phone: { in: phoneCandidates } },
      });
      if (existingPhone) {
        return NextResponse.json(
          { error: "Ce numéro de téléphone est déjà enregistré sur ROVIA." },
          { status: 409 }
        );
      }

      if (cleanEmail) {
        const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
        if (existingEmail) {
          return NextResponse.json(
            { error: "Cette adresse e-mail est déjà utilisée." },
            { status: 409 }
          );
        }
      }

      const docsList = Array.isArray(documents)
        ? documents
            .filter((d: any) => d?.type && d?.fileName)
            .map((d: any) => ({
              type: String(d.type),
              fileName: String(d.fileName),
              fileUrl: d.fileUrl ? String(d.fileUrl) : `/uploads/${d.fileName}`,
              status: "PENDING",
            }))
        : [];

      const user = await prisma.user.create({
        data: {
          role: "MECHANIC",
          phone: cleanPhone,
          phoneVerified: true,
          email: cleanEmail,
          passwordHash: hashPassword(password),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          mechanicProfile: {
            create: {
              businessName: businessName?.trim() || `Atelier ${firstName.trim()} ${lastName.trim()}`,
              specialties: JSON.stringify(Array.isArray(specialties) ? specialties : []),
              experienceYears: Number(experienceYears) || 0,
              interventionZone: interventionZone?.trim() || "Cotonou, Bénin",
              verificationStatus: "PENDING", // Validation administrative obligatoire
              isAvailable: false,
              documents: docsList.length > 0 ? { create: docsList } : undefined,
            },
          },
        },
        include: {
          mechanicProfile: { include: { documents: true } },
        },
      });

      const res = NextResponse.json(
        {
          success: true,
          message: "Compte créé en attente de validation administrative.",
          user: sanitizeUser(user),
        },
        { status: 201 }
      );
      return attachSessionCookie(res, user.id, "MECHANIC");
    }

    // LOGIN (strict : identifiant téléphone ou email + mot de passe réel)
    const rawLogin = (identifier || phone || email || "").trim();
    if (!rawLogin || !password) {
      return NextResponse.json(
        { error: "Veuillez saisir votre numéro de téléphone (ou e-mail) et votre mot de passe." },
        { status: 400 }
      );
    }

    const phoneCandidates = buildPhoneCandidates(rawLogin);
    const emailCandidate = rawLogin.includes("@") ? rawLogin.toLowerCase() : "";

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          ...(phoneCandidates.length > 0 ? [{ phone: { in: phoneCandidates } }] : []),
          ...(emailCandidate ? [{ email: emailCandidate }] : []),
        ],
      },
      include: {
        clientProfile: { include: { vehicles: { orderBy: { createdAt: "desc" } } } },
        mechanicProfile: { include: { documents: true } },
        adminAccount: true,
      },
    });

    if (!existingUser || !verifyPassword(password, existingUser.passwordHash)) {
      return NextResponse.json(
        { error: "Identifiant (téléphone/e-mail) ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    if (!existingUser.isActive) {
      return NextResponse.json(
        { error: "Ce compte a été suspendu. Contactez l'administration ROVIA." },
        { status: 403 }
      );
    }

    if (role && existingUser.role !== role) {
      const roleLabels: Record<string, string> = {
        CLIENT: "Client",
        MECHANIC: "Mécanicien Pro",
        ADMIN: "Administration",
      };
      return NextResponse.json(
        {
          error: `Ce compte est enregistré comme « ${roleLabels[existingUser.role] || existingUser.role} ». Veuillez sélectionner l'onglet correspondant.`,
        },
        { status: 403 }
      );
    }

    const userRole = existingUser.role as "CLIENT" | "MECHANIC" | "ADMIN";
    const res = NextResponse.json({
      success: true,
      user: sanitizeUser(existingUser),
    });
    return attachSessionCookie(res, existingUser.id, userRole);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
