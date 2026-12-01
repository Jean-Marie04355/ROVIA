import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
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
import { releaseExpiredSuspensions } from "@/lib/suspensions";

export async function GET(request: Request) {
  try {
    await releaseExpiredSuspensions();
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

      const uploadDir = path.join(process.cwd(), "uploads", "documents");
      const preparedDocs: Array<{ type: string; fileName: string; storedFileName?: string }> = [];

      if (Array.isArray(documents)) {
        for (const d of documents) {
          if (!d?.type || !d?.fileName) continue;
          const safeName = String(d.fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
          let storedFileName: string | undefined;
          if (d.fileBase64) {
            try {
              await fs.mkdir(uploadDir, { recursive: true });
              const cleanB64 = String(d.fileBase64).replace(/^data:[^;]+;base64,/, "");
              const buf = Buffer.from(cleanB64, "base64");
              if (buf.length > 0 && buf.length <= 10 * 1024 * 1024) {
                storedFileName = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}_${safeName}`;
                await fs.writeFile(path.join(uploadDir, storedFileName), buf);
              }
            } catch {}
          }
          preparedDocs.push({
            type: String(d.type),
            fileName: safeName,
            storedFileName,
          });
        }
      }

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
              documents:
                preparedDocs.length > 0
                  ? {
                      create: preparedDocs.map((d) => ({
                        type: d.type,
                        fileName: d.fileName,
                        fileUrl: d.storedFileName
                          ? `/api/documents/pending?file=${encodeURIComponent(d.storedFileName)}`
                          : `/uploads/${d.fileName}`,
                        status: "PENDING",
                      })),
                    }
                  : undefined,
            },
          },
        },
        include: {
          mechanicProfile: { include: { documents: true } },
        },
      });

      // Mettre à jour l'URL canonique avec l'ID réel du document créé
      if (user.mechanicProfile?.documents) {
        for (let i = 0; i < user.mechanicProfile.documents.length; i++) {
          const doc = user.mechanicProfile.documents[i];
          const stored = preparedDocs[i]?.storedFileName;
          const nextUrl = stored
            ? `/api/documents/${doc.id}?file=${encodeURIComponent(stored)}`
            : `/api/documents/${doc.id}`;
          await prisma.mechanicDocument.update({
            where: { id: doc.id },
            data: { fileUrl: nextUrl },
          });
          doc.fileUrl = nextUrl;
        }
      }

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
    await releaseExpiredSuspensions();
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
