import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/messages?interventionId=xxx
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const interventionId = searchParams.get("interventionId");

    if (!interventionId) {
      return NextResponse.json({ error: "interventionId requis" }, { status: 400 });
    }

    // Chercher ou créer la conversation liée à l'intervention
    let conversation = await prisma.conversation.findUnique({
      where: { interventionId },
      include: {
        messages: {
          include: { sender: true },
          orderBy: { createdAt: "asc" },
        },
        intervention: {
          include: {
            mechanic: { include: { user: true } },
            request: { include: { client: { include: { user: true } } } },
          },
        },
      },
    });

    if (!conversation) {
      // Trouver l'intervention
      const intervention = await prisma.intervention.findUnique({
        where: { id: interventionId },
        include: {
          mechanic: { include: { user: true } },
          request: { include: { client: { include: { user: true } } } },
        },
      });

      if (!intervention) {
        return NextResponse.json({ error: "Intervention introuvable." }, { status: 404 });
      }

      // Créer la conversation avec un premier message de bienvenue du mécanicien
      conversation = await prisma.conversation.create({
        data: {
          interventionId,
          messages: {
            create: [
              {
                senderId: intervention.mechanic.userId,
                content: "Bonjour ! J'ai bien accepté votre demande d'assistance. Je prépare mon équipement et je suis en route vers vous.",
              },
            ],
          },
        },
        include: {
          messages: {
            include: { sender: true },
            orderBy: { createdAt: "asc" },
          },
          intervention: {
            include: {
              mechanic: { include: { user: true } },
              request: { include: { client: { include: { user: true } } } },
            },
          },
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        conversationId: conversation.id,
        messages: conversation.messages.map((m) => ({
          id: m.id,
          content: m.content,
          createdAt: m.createdAt,
          senderId: m.senderId,
          senderName: m.sender?.firstName ? `${m.sender.firstName} ${m.sender.lastName}` : "Utilisateur",
          senderRole: m.sender?.role || "USER",
        })),
        clientPhone: conversation.intervention?.request?.client?.user?.phone || "+22997123456",
        mechanicPhone: conversation.intervention?.mechanic?.user?.phone || "+22997123456",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

// POST /api/messages
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { interventionId, content, senderRole = "CLIENT" } = body;

    if (!interventionId || !content) {
      return NextResponse.json({ error: "interventionId et content sont requis." }, { status: 400 });
    }

    const intervention = await prisma.intervention.findUnique({
      where: { id: interventionId },
      include: {
        mechanic: { include: { user: true } },
        request: { include: { client: { include: { user: true } } } },
        conversation: true,
      },
    });

    if (!intervention) {
      return NextResponse.json({ error: "Intervention introuvable." }, { status: 404 });
    }

    // Trouver ou créer la conversation
    let convId = intervention.conversation?.id;
    if (!convId) {
      const newConv = await prisma.conversation.create({
        data: { interventionId },
      });
      convId = newConv.id;
    }

    // Déterminer le senderId
    const senderId =
      senderRole === "MECHANIC"
        ? intervention.mechanic.userId
        : intervention.request.client.userId;

    const message = await prisma.message.create({
      data: {
        conversationId: convId,
        senderId,
        content,
      },
      include: {
        sender: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: message.id,
        content: message.content,
        createdAt: message.createdAt,
        senderId: message.senderId,
        senderName: message.sender?.firstName ? `${message.sender.firstName} ${message.sender.lastName}` : "Utilisateur",
        senderRole: message.sender?.role || senderRole,
      },
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
