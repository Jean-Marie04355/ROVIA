import { NextResponse } from "next/server";
import { getPlatformConfig } from "@/lib/config";

export async function GET() {
  try {
    const config = await getPlatformConfig();
    return NextResponse.json({ success: true, data: config });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
