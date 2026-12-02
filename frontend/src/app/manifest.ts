import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ROVIA — Dépannage Mécanique Immédiat",
    short_name: "ROVIA",
    description:
      "Plateforme professionnelle de dépannage mécanique géolocalisé à Cotonou : espace Client et espace Mécanicien Pro.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0F172A",
    theme_color: "#0F172A",
    lang: "fr",
    categories: ["navigation", "utilities", "business"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Espace Client",
        short_name: "Client",
        description: "Signaler une panne et suivre un mécanicien",
        url: "/client",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "ROVIA Pro Mécanicien",
        short_name: "Mécanicien",
        description: "Recevoir les alertes GPS et gérer vos interventions",
        url: "/mechanic",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
