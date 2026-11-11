import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Gestion Administrative des Mécaniciens & Validations
export async function GET() {
  try {
    const pendingMechanics = await prisma.mechanicProfile.findMany({
      include: {
        user: true,
        documents: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: pendingMechanics });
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
    const { mechanicProfileId, action, rejectionReason, adminId } = body;

    // Actions: "APPROVE", "REJECT", "DOCUMENTS_REQUIRED", "SUSPEND"
    let newStatus = "PENDING";
    if (action === "APPROVE") newStatus = "APPROVED";
    if (action === "REJECT") newStatus = "REJECTED";
    if (action === "DOCUMENTS_REQUIRED") newStatus = "DOCUMENTS_REQUIRED";
    if (action === "SUSPEND") newStatus = "SUSPENDED";

    const updated = await prisma.mechanicProfile.update({
      where: { id: mechanicProfileId },
      data: {
        verificationStatus: newStatus,
        rejectionReason: rejectionReason || null,
        approvedAt: action === "APPROVE" ? new Date() : null,
        // If suspended or rejected, automatically turn off availability
        isAvailable: action === "APPROVE" ? undefined : false,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Statut mis à jour : ${newStatus}`,
      data: updated,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
