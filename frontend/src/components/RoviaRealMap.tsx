"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, ZoomIn, ZoomOut, Layers, Navigation } from "lucide-react";

export interface RouteOptionInfo {
  index: number;
  distanceKm: number;
  durationMin: number;
  summary: string;
  steps: string[];
  coordinates: [number, number][];
}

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
  searchingRadar?: boolean;
  selectedRouteIndex?: number;
  onRouteCalculated?: (routes: RouteOptionInfo[], activeIndex: number) => void;
}

function formatOsrmStep(step: any): string {
  const type = step?.maneuver?.type || "continue";
  const modifier = step?.maneuver?.modifier || "";
  const road = step?.name ? ` sur ${step.name}` : "";
  const dist = step?.distance ? ` (${step.distance >= 1000 ? `${(step.distance / 1000).toFixed(1)} km` : `${Math.round(step.distance)} m`})` : "";

  if (type === "depart") return `Départ${road}${dist}`;
  if (type === "arrive") return `Arrivée chez le client`;
  if (type === "roundabout" || type === "rotary") return `Prendre le rond-point${road}${dist}`;
  if (modifier.includes("left")) return `Tourner à gauche${road}${dist}`;
  if (modifier.includes("right")) return `Tourner à droite${road}${dist}`;
  if (modifier.includes("uturn")) return `Faire demi-tour${road}${dist}`;
  return `Continuer tout droit${road}${dist}`;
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
  searchingRadar = false,
  selectedRouteIndex = 0,
  onRouteCalculated,
}: RoviaRealMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const clientMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const searchRadarRef = useRef<L.Circle | null>(null);
  const mechanicMarkersRef = useRef<L.Marker[]>([]);
  const routeLayersRef = useRef<L.Polyline[]>([]);
  const lastRouteKeyRef = useRef<string>("");
  const lastFittedTargetRef = useRef<string>("");

  const [mapStyle, setMapStyle] = useState<"standard" | "voyager" | "dark">("standard");
  const [routeOptions, setRouteOptions] = useState<RouteOptionInfo[]>([]);
  const [internalRouteIndex, setInternalRouteIndex] = useState<number>(0);
  const onMapClickLocationRef = useRef(onMapClickLocation);
  const onRouteCalculatedRef = useRef(onRouteCalculated);

  const activeRouteIndex = selectedRouteIndex ?? internalRouteIndex;

  useEffect(() => {
    onMapClickLocationRef.current = onMapClickLocation;
  }, [onMapClickLocation]);

  useEffect(() => {
    onRouteCalculatedRef.current = onRouteCalculated;
  }, [onRouteCalculated]);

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

    // Adapter automatiquement la taille de la carte lors d'un redimensionnement mobile
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      clientMarkerRef.current = null;
      accuracyCircleRef.current = null;
      searchRadarRef.current = null;
      mechanicMarkersRef.current = [];
      routeLayersRef.current = [];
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
      if (!showRoute) {
        map.panTo([lat, lng], { animate: true, duration: 0.7 });
      }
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

    // Radar visuel quand la recherche client est en cours
    if (searchRadarRef.current) {
      try { map.removeLayer(searchRadarRef.current); } catch {}
      searchRadarRef.current = null;
    }
    if (searchingRadar && clientCoords) {
      searchRadarRef.current = L.circle([clientCoords.lat, clientCoords.lng], {
        radius: 650,
        color: "#247BCE",
        fillColor: "#38BDF8",
        fillOpacity: 0.14,
        weight: 2,
        dashArray: "6, 6",
      }).addTo(map);
    }

    // Center map on initial load
    map.setView([lat, lng], 15);
  }, [clientCoords, interactive, onMapClickLocation, searchingRadar]);

  // 3B. Keep search radar circle synced cleanly when clientCoords moves
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (searchRadarRef.current) {
      try { map.removeLayer(searchRadarRef.current); } catch {}
      searchRadarRef.current = null;
    }
    if (searchingRadar && clientCoords) {
      searchRadarRef.current = L.circle([clientCoords.lat, clientCoords.lng], {
        radius: 650,
        color: "#247BCE",
        fillColor: "#38BDF8",
        fillOpacity: 0.14,
        weight: 2,
        dashArray: "6, 6",
      }).addTo(map);
    }
  }, [searchingRadar, clientCoords]);

  // 4. Update Mechanic Markers (inclut toujours le mécanicien assigné si présent)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing mechanic markers
    mechanicMarkersRef.current.forEach((m) => map.removeLayer(m));
    mechanicMarkersRef.current = [];

    const markersToRender: MechanicPin[] = [...mechanics];
    if (
      selectedMechanic &&
      selectedMechanic.lat &&
      selectedMechanic.lng &&
      !markersToRender.some((m) => m.id === selectedMechanic.id)
    ) {
      markersToRender.push(selectedMechanic);
    }

    markersToRender.forEach((mech) => {
      if (!mech.lat || !mech.lng) return;

      const isSelected = selectedMechanic?.id === mech.id;
      const proximityColor = isSelected ? "#247BCE" : mech.isNearby === false ? "#D97706" : "#059669";
      const proximityDot = isSelected ? "#38BDF8" : mech.isNearby === false ? "#F59E0B" : "#10B981";

      const mechIcon = L.divIcon({
        className: "rovia-mech-pin",
        html: `
          <div style="display: flex; flex-direction: column; align-items: center; cursor: pointer; transition: transform 0.2s ease;">
            <div style="background: ${isSelected ? "#0F172A" : "#FFFFFF"}; color: ${isSelected ? "#FFFFFF" : "#0F172A"}; font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; box-shadow: 0 4px 14px rgba(0,0,0,0.22); border: 1.5px solid ${isSelected ? "#38BDF8" : "#E2E8F0"}; white-space: nowrap; display: flex; align-items: center; gap: 4px; margin-bottom: 3px;">
              <span style="display: inline-block; width: 7px; height: 7px; background: ${proximityDot}; border-radius: 50%;"></span>
              <span style="color: #F59E0B;">★ ${mech.rating || 4.9}</span>
              <span>• ${mech.name.split(" ")[0]}</span>
              <span style="color: ${isSelected ? "#38BDF8" : proximityColor}; font-weight: 800;">(${mech.distance})</span>
            </div>
            <div style="position: relative; width: 40px; height: 40px; border-radius: 14px; background: ${
              isSelected ? "#247BCE" : "#101B2A"
            }; color: #FFFFFF; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(0,0,0,0.35); border: 2.5px solid #FFFFFF;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F28A38" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
              </svg>
            </div>
          </div>
        `,
        iconSize: [170, 60],
        iconAnchor: [85, 50],
      });

      const marker = L.marker([mech.lat, mech.lng], {
        icon: mechIcon,
        zIndexOffset: isSelected ? 2500 : 1000,
      }).addTo(map);

      marker.on("click", () => {
        if (onSelectMechanic) onSelectMechanic(mech);
      });

      mechanicMarkersRef.current.push(marker);
    });
  }, [mechanics, selectedMechanic, onSelectMechanic]);

  // 5. Draw Road Route(s) between Selected Mechanic & Client via OSRM (fallback ligne directe)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const clearRouteLayers = () => {
      routeLayersRef.current.forEach((l) => {
        try { map.removeLayer(l); } catch {}
      });
      routeLayersRef.current = [];
    };

    if (!showRoute || !selectedMechanic || !clientCoords || !selectedMechanic.lat || !selectedMechanic.lng) {
      clearRouteLayers();
      setRouteOptions([]);
      lastRouteKeyRef.current = "";
      lastFittedTargetRef.current = "";
      return;
    }

    const start: [number, number] = [selectedMechanic.lat, selectedMechanic.lng];
    const end: [number, number] = [clientCoords.lat, clientCoords.lng];
    const routeKey = `${start[0].toFixed(4)},${start[1].toFixed(4)}->${end[0].toFixed(4)},${end[1].toFixed(4)}`;

    const drawPolylines = (options: RouteOptionInfo[], activeIdx: number) => {
      clearRouteLayers();
      // Alternatives en gris-bleu pointillé
      options.forEach((opt, idx) => {
        if (idx === activeIdx || opt.coordinates.length < 2) return;
        const altLine = L.polyline(opt.coordinates, {
          color: "#94A3B8",
          weight: 4,
          opacity: 0.7,
          dashArray: "6, 8",
          lineCap: "round",
        }).addTo(map);
        altLine.on("click", () => {
          setInternalRouteIndex(idx);
          if (onRouteCalculatedRef.current) onRouteCalculatedRef.current(options, idx);
        });
        routeLayersRef.current.push(altLine);
      });

      // Itinéraire actif façon Google Maps (contour blanc + tracé bleu ROVIA)
      const activeOpt = options[activeIdx] || options[0];
      if (activeOpt && activeOpt.coordinates.length >= 2) {
        const casing = L.polyline(activeOpt.coordinates, {
          color: "#FFFFFF",
          weight: 9,
          opacity: 0.92,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(map);
        const mainLine = L.polyline(activeOpt.coordinates, {
          color: "#247BCE",
          weight: 5.5,
          opacity: 0.95,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(map);
        routeLayersRef.current.push(casing, mainLine);
      }

      const targetKey = `${selectedMechanic.id}:${end[0].toFixed(3)},${end[1].toFixed(3)}`;
      if (lastFittedTargetRef.current !== targetKey) {
        lastFittedTargetRef.current = targetKey;
        const bounds = L.latLngBounds([start, end]);
        map.fitBounds(bounds, { padding: [90, 90], maxZoom: 16 });
      }
    };

    if (lastRouteKeyRef.current === routeKey && routeOptions.length > 0) {
      drawPolylines(routeOptions, activeRouteIndex);
      return;
    }
    lastRouteKeyRef.current = routeKey;

    let cancelled = false;
    const controller = new AbortController();

    fetch(
      `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson&alternatives=true&steps=true`,
      { signal: controller.signal }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        if (json && Array.isArray(json.routes) && json.routes.length > 0) {
          const parsed: RouteOptionInfo[] = json.routes.map((rt: any, idx: number) => {
            const coords: [number, number][] = Array.isArray(rt.geometry?.coordinates)
              ? rt.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]])
              : [start, end];
            const legs = Array.isArray(rt.legs) ? rt.legs : [];
            const rawSteps = legs.flatMap((leg: any) => (Array.isArray(leg.steps) ? leg.steps : []));
            const steps: string[] = rawSteps.slice(0, 8).map(formatOsrmStep);
            const summary = legs[0]?.summary || (idx === 0 ? "Itinéraire le plus rapide" : `Option ${idx + 1}`);
            return {
              index: idx,
              distanceKm: Math.max(0.2, Number(((rt.distance || 0) / 1000).toFixed(1))),
              durationMin: Math.max(1, Math.round((rt.duration || 60) / 60)),
              summary,
              steps,
              coordinates: coords,
            };
          });
          const safeIdx = Math.min(activeRouteIndex, parsed.length - 1);
          setRouteOptions(parsed);
          drawPolylines(parsed, safeIdx);
          if (onRouteCalculatedRef.current) onRouteCalculatedRef.current(parsed, safeIdx);
          return;
        }
        throw new Error("No OSRM routes");
      })
      .catch(() => {
        if (cancelled) return;
        const fallback: RouteOptionInfo[] = [
          {
            index: 0,
            distanceKm: Math.max(
              0.3,
              Number(
                (
                  (Math.hypot(end[0] - start[0], end[1] - start[1]) * 111.32 * 1.3)
                ).toFixed(1)
              )
            ),
            durationMin: 5,
            summary: "Trajet direct estimé",
            steps: ["Suivre la direction indiquée vers le point client"],
            coordinates: [start, end],
          },
        ];
        setRouteOptions(fallback);
        drawPolylines(fallback, 0);
        if (onRouteCalculatedRef.current) onRouteCalculatedRef.current(fallback, 0);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedMechanic, clientCoords, showRoute, activeRouteIndex]);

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

      {/* Floating Route Info / Search Radar Pill */}
      {searchingRadar && (
        <div className="absolute top-3 left-3 z-20 bg-[#0F172A]/95 text-white px-3.5 py-2 rounded-2xl shadow-lg border border-blue-400/40 flex items-center gap-2 text-xs font-bold">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-400" />
          </span>
          <span>Recherche de mécanicien en cours...</span>
        </div>
      )}

      {showRoute && routeOptions.length > 0 && (
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 max-w-[75%]">
          {routeOptions.map((opt, idx) => {
            const active = idx === activeRouteIndex;
            return (
              <button
                key={opt.index}
                type="button"
                onClick={() => {
                  setInternalRouteIndex(idx);
                  if (onRouteCalculatedRef.current) onRouteCalculatedRef.current(routeOptions, idx);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black shadow-md border flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? "bg-[#247BCE] text-white border-white/40"
                    : "bg-white/95 text-slate-700 border-slate-200 hover:bg-blue-50"
                }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  {idx === 0 ? "Itinéraire" : `Alt. ${idx}`} • {opt.durationMin} min ({opt.distanceKm} km)
                </span>
              </button>
            );
          })}
        </div>
      )}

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
