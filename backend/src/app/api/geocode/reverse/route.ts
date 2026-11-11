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

    // Smart fallback based on coordinates
    let detectedCity = "Abidjan";
    let detectedCountry = "Côte d'Ivoire";
    let detectedQuartier = "Zone urbaine";

    // Cotonou / Bénin bounding box: Lat ~6.2 to 6.5, Lng ~2.2 to 2.6
    if (lat >= 6.2 && lat <= 6.6 && lng >= 2.2 && lng <= 2.6) {
      detectedCity = "Cotonou";
      detectedCountry = "Bénin";
      if (lat > 6.36 && lng > 2.41) detectedQuartier = "Akpakpa / Port";
      else if (lat > 6.36 && lng <= 2.41) detectedQuartier = "Étoile Rouge / Sainte-Rita";
      else if (lat <= 6.36 && lng <= 2.40) detectedQuartier = "Haie Vive / Fidjrossè";
      else detectedQuartier = "Haie Vive / Marina";
    } else if (lat >= 5.2 && lat <= 5.5 && lng >= -4.2 && lng <= -3.8) {
      detectedCity = "Abidjan";
      detectedCountry = "Côte d'Ivoire";
      if (lng > -4.01) detectedQuartier = "Cocody Riviera";
      else detectedQuartier = "Plateau / Treichville";
    } else {
      detectedCity = "Localisation GPS";
      detectedCountry = "";
    }

    const fallbackAddress = detectedCountry
      ? `${detectedQuartier}, ${detectedCity}, ${detectedCountry} (${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E)`
      : `Position exacte : ${lat.toFixed(4)}°, ${lng.toFixed(4)}°`;

    return NextResponse.json({
      success: true,
      data: {
        formattedAddress: fallbackAddress,
        displayName: fallbackAddress,
        quartier: detectedQuartier,
        city: detectedCity,
        country: detectedCountry,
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
