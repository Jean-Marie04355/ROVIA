import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ROVIA - Dépannage Mécanique Immédiat",
  description: "Plateforme professionnelle de dépannage mécanique à la demande, inspirée de la fluidité de Yango",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="light">
      <body className="antialiased min-h-screen bg-[#F8FAFC] text-slate-900 selection:bg-rose-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
