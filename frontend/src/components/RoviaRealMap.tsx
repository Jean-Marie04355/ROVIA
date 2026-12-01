"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, ZoomIn, ZoomOut, Compass, Layers } from "lucide-react";

interface MechanicPin {
  id: string;
  name: string;
  businessName: string;
  rating: number;
  lat: number;
  lng: number;
  distance: string;
  eta: string;
  specialty?: string;
  phone?: string;
  isNearby?: boolean;
}

interface RoviaRealMapProps {
  clientCoords: { lat: number; lng: number; accuracy?: number };
  clientAddress?: string;
  mechanics?: MechanicPin[];
  selectedMechanic?: MechanicPin | null;
  focusBoundsPoints?: [[number, number], [number, number]] | null;
  onSelectMechanic?: (mechanic: MechanicPin) => void;
  onMapClickLocation?: (coords: { lat: number; lng: number }) => void;
  height?: string;
  interactive?: boolean;
  showRoute?: boolean;
}

export default function RoviaRealMap({
  clientCoords,
  clientAddress = "Votre position",
  mechanics = [],
  selectedMechanic,
  focusBoundsPoints,
  onSelectMechanic,
  onMapClickLocation,
  height = "100%",
  interactive = true,
  showRoute = true,
}: RoviaRealMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const clientMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const mechanicMarkersRef = useRef<L.Marker[]>([]);
  const routeLineRef = useRef<L.Polyline | null>(null);

  const [mapStyle, setMapStyle] = useState<"standard" | "voyager" | "dark">("standard");
  const onMapClickLocationRef = useRef(onMapClickLocation);

  useEffect(() => {
    onMapClickLocationRef.current = onMapClickLocation;
  }, [onMapClickLocation]);

  // 1. Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const initialLat = clientCoords?.lat || 6.3578;
    const initialLng = clientCoords?.lng || 2.4034;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 15,
      zoomControl: false,
      attributionControl: false,
    });

    mapInstanceRef.current = map;

    // Add initial tile layer
    const tileUrl =
      mapStyle === "voyager"
        ? "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        : mapStyle === "dark"
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

    L.tileLayer(tileUrl, {
      maxZoom: 19,
      subdomains: "abc",
    }).addTo(map);

    // Map click handler to pick location without losing reference
    map.on("click", (e: L.LeafletMouseEvent) => {
      if (interactive && onMapClickLocationRef.current) {
        map.panTo([e.latlng.lat, e.latlng.lng], { animate: true, duration: 0.6 });
        onMapClickLocationRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      clientMarkerRef.current = null;
      accuracyCircleRef.current = null;
      mechanicMarkersRef.current = [];
      routeLineRef.current = null;
    };
  }, []);

  // 2. Change Tile Layer when mapStyle changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        map.removeLayer(layer);
      }
    });

    const tileUrl =
      mapStyle === "voyager"
        ? "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        : mapStyle === "dark"
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

    L.tileLayer(tileUrl, {
      maxZoom: 19,
      subdomains: "abc",
    }).addTo(map);
  }, [mapStyle]);

  // 3. Update Client Marker & Accuracy Circle (Stabilisé et toujours visible)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !clientCoords) return;

    const { lat, lng, accuracy = 15 } = clientCoords;

    // Si le marker existe déjà ET est bien rattaché à l'instance active de la carte
    if (clientMarkerRef.current && map.hasLayer(clientMarkerRef.current)) {
      clientMarkerRef.current.setLatLng([lat, lng]);
      if (accuracyCircleRef.current && map.hasLayer(accuracyCircleRef.current)) {
        accuracyCircleRef.current.setLatLng([lat, lng]);
        accuracyCircleRef.current.setRadius(Math.max(accuracy, 25));
      }
      map.panTo([lat, lng], { animate: true, duration: 0.7 });
      return;
    }

    // Nettoyer toute référence orpheline
    if (clientMarkerRef.current) {
      try { map.removeLayer(clientMarkerRef.current); } catch {}
      clientMarkerRef.current = null;
    }
    if (accuracyCircleRef.current) {
      try { map.removeLayer(accuracyCircleRef.current); } catch {}
      accuracyCircleRef.current = null;
    }

    // Client custom animated divIcon avec repère déplaçable
    const clientIcon = L.divIcon({
      className: "rovia-client-pin",
      html: `
        <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: grab; user-select: none;">
          <!-- Halo radar animé pulsant -->
          <div style="position: absolute; top: 12px; left: 50%; transform: translate(-50%, -50%); width: 46px; height: 46px; background: rgba(36, 123, 206, 0.35); border-radius: 50%; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          
          <!-- Point central bleu vif ROVIA avec bordure blanche et centre blanc -->
          <div style="width: 26px; height: 26px; background: #247BCE; border: 3.5px solid #FFFFFF; border-radius: 50%; box-shadow: 0 4px 16px rgba(36,123,206,0.85), 0 2px 6px rgba(0,0,0,0.4); z-index: 10; display: flex; align-items: center; justify-content: center; position: relative;">
            <div style="width: 8px; height: 8px; background: #FFFFFF; border-radius: 50%;"></div>
          </div>

          <!-- Étiquette visible "Vous êtes ici" -->
          <div style="margin-top: 4px; background: #101B2A; color: #FFFFFF; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; box-shadow: 0 4px 14px rgba(0,0,0,0.3); white-space: nowrap; border: 1.5px solid rgba(255,255,255,0.25); z-index: 11; display: flex; align-items: center; gap: 5px;">
            <span style="display: inline-block; width: 6px; height: 6px; background: #10B981; border-radius: 50%; box-shadow: 0 0 6px #10B981;"></span>
            <span>Vous êtes ici</span>
          </div>
        </div>
      `,
      iconSize: [130, 54],
      iconAnchor: [65, 13],
    });

    const marker = L.marker([lat, lng], { 
      icon: clientIcon, 
      zIndexOffset: 3000,
      draggable: interactive 
    }).addTo(map);
    
    // Support du déplacement du repère à la souris ou au doigt
    if (interactive && onMapClickLocation) {
      marker.on("dragend", (e: any) => {
        const newPos = e.target.getLatLng();
        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.setLatLng(newPos);
        }
        map.panTo([newPos.lat, newPos.lng], { animate: true, duration: 0.5 });
        onMapClickLocation({ lat: newPos.lat, lng: newPos.lng });
      });
    }

    clientMarkerRef.current = marker;

    // Accuracy circle
    const circle = L.circle([lat, lng], {
      radius: Math.max(accuracy, 25),
      color: "#247BCE",
      fillColor: "#247BCE",
      fillOpacity: 0.15,
      weight: 1.5,
    }).addTo(map);
    accuracyCircleRef.current = circle;

    // Center map on initial load
    map.setView([lat, lng], 15);
  }, [clientCoords, interactive, onMapClickLocation]);

  // 4. Update Mechanic Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing mechanic markers
    mechanicMarkersRef.current.forEach((m) => map.removeLayer(m));
    mechanicMarkersRef.current = [];

    mechanics.forEach((mech) => {
      if (!mech.lat || !mech.lng) return;

      const isSelected = selectedMechanic?.id === mech.id;
      const proximityColor = mech.isNearby === false ? "#D97706" : "#059669";
      const proximityDot = mech.isNearby === false ? "#F59E0B" : "#10B981";

      const mechIcon = L.divIcon({
        className: "rovia-mech-pin",
        html: `
          <div style="display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.2s ease;">
            <div style="background: #FFFFFF; color: #0F172A; font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 999px; box-shadow: 0 4px 12px rgba(0,0,0,0.18); border: 1px solid #E2E8F0; white-space: nowrap; display: flex; align-items: center; gap: 4px; margin-bottom: 2px;">
              <span style="display: inline-block; width: 7px; height: 7px; background: ${proximityDot}; border-radius: 50%;"></span>
              <span style="color: #F59E0B;">★ ${mech.rating || 4.9}</span>
              <span>• ${mech.name.split(" ")[0]}</span>
              <span style="color: ${proximityColor}; font-weight: 800;">(${mech.distance})</span>
            </div>
            <div style="width: 38px; height: 38px; border-radius: 14px; background: ${
              isSelected ? "#247BCE" : "#101B2A"
            }; color: #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(0,0,0,0.3); border: 2.5px solid #FFFFFF;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F28A38" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
              </svg>
            </div>
          </div>
        `,
        iconSize: [160, 56],
        iconAnchor: [80, 48],
      });

      const marker = L.marker([mech.lat, mech.lng], { icon: mechIcon }).addTo(map);

      marker.on("click", () => {
        if (onSelectMechanic) onSelectMechanic(mech);
      });

      mechanicMarkersRef.current.push(marker);
    });
  }, [mechanics, selectedMechanic, onSelectMechanic]);

  // 5. Draw Route Line between Client & Selected Mechanic
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }

    if (showRoute && selectedMechanic && clientCoords && selectedMechanic.lat && selectedMechanic.lng) {
      const start: [number, number] = [selectedMechanic.lat, selectedMechanic.lng];
      const end: [number, number] = [clientCoords.lat, clientCoords.lng];

      // Draw a curved/dashed route polyline
      const line = L.polyline([start, end], {
        color: "#247BCE",
        weight: 5,
        opacity: 0.85,
        dashArray: "8, 8",
        lineCap: "round",
      }).addTo(map);

      routeLineRef.current = line;

      // Fit bounds to show both client and mechanic with comfortable padding
      const bounds = L.latLngBounds([start, end]);
      map.fitBounds(bounds, { padding: [120, 120] });
    }
  }, [selectedMechanic, clientCoords, showRoute]);

  // 6. Focus Bounds when client clicks on a nearby/far mechanic pill
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !focusBoundsPoints) return;
    try {
      const bounds = L.latLngBounds(focusBoundsPoints);
      map.fitBounds(bounds, { padding: [90, 90], maxZoom: 15, animate: true });
    } catch {}
  }, [focusBoundsPoints]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map || !clientCoords) return;
    map.flyTo([clientCoords.lat, clientCoords.lng], 16, { animate: true, duration: 1 });
  };

  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  return (
    <div className="relative w-full h-full overflow-hidden" style={{ height }}>
      {/* Map Container */}
      <div ref={mapContainerRef} className="w-full h-full z-0 bg-slate-100" />

      {/* Floating Controls Right Side (Positioned safely below the top switcher) */}
      <div className="absolute top-16 right-4 z-20 flex flex-col gap-2">
        {/* Recenter GPS */}
        <button
          onClick={handleRecenter}
          title="Recentrer sur ma position"
          className="w-10 h-10 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-slate-200 text-slate-700 hover:text-[#247BCE] hover:bg-blue-50 flex items-center justify-center transition cursor-pointer active:scale-95"
        >
          <LocateFixed className="w-4 h-4 text-[#247BCE]" />
        </button>

        {/* Zoom In */}
        <button
          onClick={handleZoomIn}
          title="Zoomer"
          className="w-10 h-10 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer active:scale-95"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {/* Zoom Out */}
        <button
          onClick={handleZoomOut}
          title="Dézoomer"
          className="w-10 h-10 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer active:scale-95"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        {/* Switch Tile Style */}
        <button
          onClick={() =>
            setMapStyle((prev) => (prev === "standard" ? "voyager" : prev === "voyager" ? "dark" : "standard"))
          }
          title="Changer le style de carte"
          className="w-10 h-10 rounded-2xl bg-white/95 backdrop-blur-md shadow-lg border border-slate-200 text-slate-700 hover:text-[#247BCE] flex items-center justify-center transition cursor-pointer active:scale-95"
        >
          <Layers className="w-4 h-4" />
        </button>
      </div>

      {/* OpenStreetMap Brand Credit Badge */}
      <div className="absolute bottom-2 right-4 z-10 bg-white/85 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[10px] font-semibold text-slate-500 border border-slate-200/60 pointer-events-none shadow-sm flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>© OpenStreetMap • ROVIA Live Radar</span>
      </div>
    </div>
  );
}
