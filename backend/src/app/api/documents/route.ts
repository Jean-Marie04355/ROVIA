import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getSessionFromRequest } from "@/lib/auth";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "documents");

export async function POST(request: Request) {
  try {
    const session = getSessionFromRequest(request);
    const contentType = request.headers.get("content-type") || "";

    let documentId: string | null = null;
    let mechanicProfileId: string | null = null;
    let docType = "ID_CARD";
    let fileName = "";
    let fileBuffer: Buffer | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      documentId = formData.get("documentId") ? String(formData.get("documentId")) : null;
      mechanicProfileId = formData.get("mechanicProfileId") ? String(formData.get("mechanicProfileId")) : null;
      docType = formData.get("type") ? String(formData.get("type")) : "ID_CARD";
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
      }
      fileName = file.name || "document.pdf";
      const arrayBuf = await file.arrayBuffer();
      fileBuffer = Buffer.from(arrayBuf);
    } else {
      const body = await request.json();
      documentId = body.documentId || null;
      mechanicProfileId = body.mechanicProfileId || null;
      docType = body.type || "ID_CARD";
      fileName = body.fileName || "document.pdf";
      if (body.fileBase64) {
        const cleanB64 = String(body.fileBase64).replace(/^data:[^;]+;base64,/, "");
        fileBuffer = Buffer.from(cleanB64, "base64");
      }
    }

    if (!fileBuffer || fileBuffer.length === 0) {
      return NextResponse.json({ error: "Le fichier est vide." }, { status: 400 });
    }

    if (fileBuffer.length > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Taille maximale autorisée : 10 Mo." }, { status: 400 });
    }

    // Résoudre le profil mécanicien cible
    let targetMechanicId = mechanicProfileId;
    if (session?.role === "MECHANIC") {
      const ownProfile = await prisma.mechanicProfile.findFirst({
        where: { userId: session.userId },
      });
      if (ownProfile) targetMechanicId = ownProfile.id;
    }

    if (!targetMechanicId && documentId) {
      const existingDoc = await prisma.mechanicDocument.findUnique({ where: { id: documentId } });
      targetMechanicId = existingDoc?.mechanicProfileId || null;
    }

    if (!targetMechanicId) {
      return NextResponse.json({ error: "Profil mécanicien introuvable." }, { status: 404 });
    }

    // Sauvegarder le fichier physique sur disque
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const safeOrig = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storedFileName = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}_${safeOrig}`;
    const fullDiskPath = path.join(UPLOAD_DIR, storedFileName);
    await fs.writeFile(fullDiskPath, fileBuffer);

    let savedDoc;
    if (documentId) {
      savedDoc = await prisma.mechanicDocument.update({
        where: { id: documentId },
        data: {
          fileName: safeOrig,
          fileUrl: `/api/documents/__DOC_ID__`, // mis à jour juste après ou via storedFileName
          status: "PENDING",
          comment: null,
        },
      });
      // Stocker le nom physique dans fileUrl via paramètre propre
      savedDoc = await prisma.mechanicDocument.update({
        where: { id: savedDoc.id },
        data: {
          fileUrl: `/api/documents/${savedDoc.id}?file=${encodeURIComponent(storedFileName)}`,
        },
      });
    } else {
      savedDoc = await prisma.mechanicDocument.create({
        data: {
          mechanicProfileId: targetMechanicId,
          type: docType,
          fileName: safeOrig,
          fileUrl: "pending",
          status: "PENDING",
        },
      });
      savedDoc = await prisma.mechanicDocument.update({
        where: { id: savedDoc.id },
        data: {
          fileUrl: `/api/documents/${savedDoc.id}?file=${encodeURIComponent(storedFileName)}`,
        },
      });
    }

    // Vérifier s'il reste d'autres documents rejetés pour ce mécanicien
    const remainingRejected = await prisma.mechanicDocument.count({
      where: {
        mechanicProfileId: targetMechanicId,
        status: "REJECTED",
      },
    });

    if (remainingRejected === 0) {
      await prisma.mechanicProfile.update({
        where: { id: targetMechanicId },
        data: {
          verificationStatus: "PENDING",
          rejectionReason: null,
        },
      });
    }

    return NextResponse.json({ success: true, data: savedDoc });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur lors de l'envoi du document" },
      { status: 500 }
    );
  }
}
