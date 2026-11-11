import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ROVIA - Plateforme",
  description: "Frontend Next.js connecté au backend SQLite ROVIA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased min-h-screen bg-slate-950 text-slate-100">
        {children}
      </body>
    </html>
  );
}
