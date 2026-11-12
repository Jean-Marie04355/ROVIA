import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get("lat");
    const lngStr = searchParams.get("lng");

    if (!latStr || !lngStr) {
      return NextResponse.json({ error: "lat and lng parameters are required" }, { status: 400 });
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (isNaN(lat) || isNaN(lng)) {
      return NextResponse.json({ error: "Invalid coordinates" }, { status: 400 });
    }

    // Try OpenStreetMap Nominatim reverse geocoding first
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
      const response = await fetch(nominatimUrl, {
        headers: {
          "User-Agent": "ROVIA-Roadside-Assistance/1.0 (contact@rovia.ci)",
          "Accept-Language": "fr",
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data && data.address) {
          const addr = data.address;
          const road = addr.road || addr.pedestrian || addr.suburb || addr.neighbourhood || "";
          const quartier = addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || "";
          const city = addr.city || addr.town || addr.municipality || addr.village || addr.county || "Cotonou";
          const country = addr.country || "";

          // Build a readable localized address string
          const parts: string[] = [];
          if (road) parts.push(road);
          if (quartier && quartier !== road) parts.push(quartier);
          if (city) parts.push(city);
          if (country) parts.push(country);

          const formattedAddress = parts.length > 0 ? parts.join(", ") : data.display_name;

          return NextResponse.json({
            success: true,
            data: {
              formattedAddress,
              displayName: data.display_name,
              road,
              quartier,
              city,
              country,
              lat,
              lng,
              source: "nominatim",
            },
          });
        }
      }
    } catch (e) {
      console.warn("Nominatim reverse geocode fetch failed, using smart local fallback:", e);
    }

    // Smart precision fallback based on calibrated landmarks
    const LANDMARK_DB = [
      // Cotonou & périphérie (Bénin)
      { name: "Grand Marché Dantokpa", quartier: "Dantokpa", city: "Cotonou", country: "Bénin", lat: 6.3685, lng: 2.4332 },
      { name: "Ganhi - Zone Commerciale", quartier: "Ganhi", city: "Cotonou", country: "Bénin", lat: 6.3582, lng: 2.4312 },
      { name: "Port Autonome de Cotonou", quartier: "Zone Portuaire", city: "Cotonou", country: "Bénin", lat: 6.3530, lng: 2.4390 },
      { name: "Akpakpa PK3 - Avotrou", quartier: "Akpakpa", city: "Cotonou", country: "Bénin", lat: 6.3745, lng: 2.4589 },
      { name: "Akpakpa Dodomey - Ciné Concorde", quartier: "Akpakpa Dodomey", city: "Cotonou", country: "Bénin", lat: 6.3690, lng: 2.4490 },
      { name: "Sainte-Rita - Étoile Rouge", quartier: "Sainte-Rita", city: "Cotonou", country: "Bénin", lat: 6.3712, lng: 2.3985 },
      { name: "Place de l'Étoile Rouge", quartier: "Étoile Rouge", city: "Cotonou", country: "Bénin", lat: 6.3695, lng: 2.4080 },
      { name: "Gbégamey - Camp Guézo", quartier: "Gbégamey", city: "Cotonou", country: "Bénin", lat: 6.3660, lng: 2.4150 },
      { name: "Cadjehoun - Aéroport", quartier: "Cadjehoun", city: "Cotonou", country: "Bénin", lat: 6.3621, lng: 2.4112 },
      { name: "Haie Vive - Les Cocotiers", quartier: "Haie Vive", city: "Cotonou", country: "Bénin", lat: 6.3578, lng: 2.4034 },
      { name: "Fidjrossè - Calvaire & Plage", quartier: "Fidjrossè", city: "Cotonou", country: "Bénin", lat: 6.3541, lng: 2.3689 },
      { name: "Agla - Les Pylônes", quartier: "Agla", city: "Cotonou", country: "Bénin", lat: 6.3720, lng: 2.3780 },
      { name: "Ménontin - Stade Mathieu Kérékou", quartier: "Ménontin", city: "Cotonou", country: "Bénin", lat: 6.3850, lng: 2.3920 },
      { name: "Aidjèdo - Vêdoko", quartier: "Aidjèdo", city: "Cotonou", country: "Bénin", lat: 6.3818, lng: 2.4190 },
      { name: "Saint-Michel - Église & Boulevard", quartier: "Saint-Michel", city: "Cotonou", country: "Bénin", lat: 6.3645, lng: 2.4245 },
      { name: "Zogbo - Houéyiho", quartier: "Zogbo", city: "Cotonou", country: "Bénin", lat: 6.3780, lng: 2.4050 },
      { name: "Godomey - Échangeur", quartier: "Godomey", city: "Cotonou", country: "Bénin", lat: 6.3980, lng: 2.3450 },
      { name: "Abomey-Calavi - Université", quartier: "Abomey-Calavi", city: "Abomey-Calavi", country: "Bénin", lat: 6.4480, lng: 2.3550 },
      // Abidjan (Côte d'Ivoire)
      { name: "Cocody Riviera Golf", quartier: "Riviera Golf", city: "Abidjan", country: "Côte d'Ivoire", lat: 5.3489, lng: -3.9856 },
      { name: "Plateau - Boulevard de la République", quartier: "Plateau", city: "Abidjan", country: "Côte d'Ivoire", lat: 5.3256, lng: -4.0198 },
      { name: "Marcory Zone 4", quartier: "Zone 4", city: "Abidjan", country: "Côte d'Ivoire", lat: 5.2890, lng: -3.9920 },
      { name: "Yopougon - Siporex", quartier: "Yopougon", city: "Abidjan", country: "Côte d'Ivoire", lat: 5.3340, lng: -4.0750 },
    ];

    let closest = LANDMARK_DB[0];
    let minDistanceKm = 999999;

    for (const lm of LANDMARK_DB) {
      const dLat = (lm.lat - lat) * 111;
      const dLng = (lm.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180);
      const dist = Math.sqrt(dLat * dLat + dLng * dLng);
      if (dist < minDistanceKm) {
        minDistanceKm = dist;
        closest = lm;
      }
    }

    const lngFormatted = lng >= 0 ? `${lng.toFixed(4)}°E` : `${Math.abs(lng).toFixed(4)}°W`;
    const latFormatted = `${lat.toFixed(4)}°N`;

    let fallbackAddress = "";
    if (minDistanceKm < 2.0) {
      fallbackAddress = `${closest.name}, ${closest.city}, ${closest.country}`;
    } else if (minDistanceKm < 6.0) {
      fallbackAddress = `${closest.quartier}, ${closest.city}, ${closest.country} (${latFormatted}, ${lngFormatted})`;
    } else {
      fallbackAddress = `Position repérée : ${closest.city}, ${closest.country} (${latFormatted}, ${lngFormatted})`;
    }

    return NextResponse.json({
      success: true,
      data: {
        formattedAddress: fallbackAddress,
        displayName: fallbackAddress,
        quartier: closest.quartier,
        city: closest.city,
        country: closest.country,
        lat,
        lng,
        source: "fallback",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur géocodage" },
      { status: 500 }
    );
  }
}
