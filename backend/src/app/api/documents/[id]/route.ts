import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "documents");

function detectContentType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const isDownload = searchParams.get("download") === "1";

    const doc = await prisma.mechanicDocument.findUnique({
      where: { id },
      include: {
        mechanic: { include: { user: true } },
      },
    });

    if (!doc) {
      return NextResponse.json({ error: "Document introuvable." }, { status: 404 });
    }

    // Extraire le nom de fichier physique depuis fileUrl (?file=...)
    let diskFileName = "";
    try {
      const parsed = new URL(doc.fileUrl, "http://localhost");
      diskFileName = parsed.searchParams.get("file") || "";
    } catch {}

    if (diskFileName) {
      const safeBase = path.basename(diskFileName);
      const fullPath = path.join(UPLOAD_DIR, safeBase);
      try {
        const bytes = await fs.readFile(fullPath);
        const contentType = detectContentType(doc.fileName);
        return new NextResponse(new Uint8Array(bytes), {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${doc.fileName.replace(/"/g, "")}"`,
            "Cache-Control": "no-store",
          },
        });
      } catch {
        // Si le fichier physique est absent, on passe au rendu SVG de secours
      }
    }

    // Aperçu officiel de secours pour les documents d'amorçage (seed) sans fichier disque
    const ownerName = doc.mechanic?.user
      ? `${doc.mechanic.user.firstName} ${doc.mechanic.user.lastName}`.trim()
      : "Mécanicien ROVIA";
    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="840" height="520" viewBox="0 0 840 520">
  <rect width="840" height="520" fill="#F8FAFC"/>
  <rect x="32" y="32" width="776" height="456" rx="20" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <rect x="32" y="32" width="776" height="72" rx="20" fill="#101B2A"/>
  <text x="64" y="75" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#FFFFFF">ROVIA • Pièce justificative archivée</text>
  <text x="64" y="150" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#475569">TITULAIRE DU DOSSIER</text>
  <text x="64" y="180" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#0F172A">${ownerName.replace(/&/g, "&amp;")}</text>
  <text x="64" y="235" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#475569">TYPE DE DOCUMENT</text>
  <text x="64" y="265" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#247BCE">${doc.type}</text>
  <text x="64" y="320" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#475569">NOM DU FICHIER</text>
  <text x="64" y="350" font-family="Arial, sans-serif" font-size="18" fill="#0F172A">${doc.fileName.replace(/&/g, "&amp;")}</text>
  <text x="64" y="405" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#475569">STATUT ACTUEL</text>
  <text x="64" y="435" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="${doc.status === "REJECTED" ? "#E11D48" : doc.status === "VALIDATED" ? "#059669" : "#D97706"}">${doc.status}</text>
</svg>`;

    return new NextResponse(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${doc.fileName.replace(/\.[^.]+$/, "")}.svg"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur lecture document" },
      { status: 500 }
    );
  }
}
