// API Client for ROVIA Frontend <-> Backend SQLite API

const getApiBase = () => {
  if (typeof window !== "undefined") {
    // In browser, relative path works with Next.js rewrites avoiding any CORS issues
    return "";
  }
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
};

export async function fetchNearbyMechanics() {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/mechanics?approved=true`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("fetchNearbyMechanics fallback:", error);
    return null;
  }
}

export async function updateMechanicAvailability(
  mechanicId: string,
  isAvailable: boolean,
  coords?: { lat: number; lng: number }
) {
  try {
    const base = getApiBase();
    const payload: Record<string, unknown> = { mechanicId, isAvailable };
    if (coords) {
      payload.currentLatitude = coords.lat;
      payload.currentLongitude = coords.lng;
    }
    const res = await fetch(`${base}/api/mechanics`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (error) {
    console.warn("updateMechanicAvailability error:", error);
    return null;
  }
}

export async function updateMechanicLocation(
  mechanicId: string,
  coords: { lat: number; lng: number },
  isAvailable?: boolean
) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/mechanics`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mechanicId,
        currentLatitude: coords.lat,
        currentLongitude: coords.lng,
        ...(isAvailable !== undefined ? { isAvailable } : {}),
      }),
    });
    return await res.json();
  } catch (error) {
    console.warn("updateMechanicLocation error:", error);
    return null;
  }
}

export async function createBreakdownRequest(data: {
  breakdownType: string;
  description: string;
  latitude: number;
  longitude: number;
  addressText: string;
  vehicleName: string;
}) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/requests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (error) {
    console.warn("createBreakdownRequest error:", error);
    return null;
  }
}

export async function fetchBreakdownRequests(status?: string) {
  try {
    const base = getApiBase();
    const url = status
      ? `${base}/api/requests?status=${status}`
      : `${base}/api/requests`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("fetchBreakdownRequests error:", error);
    return null;
  }
}

export async function acceptBreakdownRequest(requestId: string, mechanicId?: string) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/interventions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, mechanicId }),
    });
    return await res.json();
  } catch (error) {
    console.warn("acceptBreakdownRequest error:", error);
    return null;
  }
}

export async function cancelInterventionByMechanic(interventionId?: string, requestId?: string) {
  try {
    const base = getApiBase();
    const query = interventionId ? `interventionId=${interventionId}` : `requestId=${requestId}`;
    const res = await fetch(`${base}/api/interventions?${query}`, {
      method: "DELETE",
    });
    return await res.json();
  } catch (error) {
    console.warn("cancelInterventionByMechanic error:", error);
    return null;
  }
}

export async function updateInterventionStep(data: {
  interventionId: string;
  step: number;
  status?: string;
  diagnosticFee?: number;
  repairFee?: number;
  partsFee?: number;
  quoteAmount?: number;
  quoteStatus?: "ACCEPTED" | "REJECTED" | "PENDING";
  rejectionReason?: string;
  completePayment?: boolean;
  paymentMethod?: string;
}) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/interventions`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (error) {
    console.warn("updateInterventionStep error:", error);
    return null;
  }
}

export async function fetchMechanicStats(mechanicId?: string) {
  try {
    const base = getApiBase();
    const url = mechanicId
      ? `${base}/api/stats?mechanicId=${mechanicId}`
      : `${base}/api/stats`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("fetchMechanicStats error:", error);
    return null;
  }
}

export async function fetchInterventionsList() {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/interventions`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("fetchInterventionsList error:", error);
    return null;
  }
}

export async function submitReview(data: {
  rating: number;
  comment: string;
  mechanicId?: string;
  interventionId?: string;
}) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (error) {
    console.warn("submitReview error:", error);
    return null;
  }
}

export async function fetchClientProfile(phone?: string) {
  try {
    const base = getApiBase();
    const url = phone ? `${base}/api/client?phone=${encodeURIComponent(phone)}` : `${base}/api/client`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("fetchClientProfile error:", error);
    return null;
  }
}

export async function updateClientAddress(address: string, phone?: string) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/client`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address, phone }),
    });
    return await res.json();
  } catch (error) {
    console.warn("updateClientAddress error:", error);
    return null;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<{
  formattedAddress: string;
  city: string;
  country: string;
  quartier?: string;
  road?: string;
} | null> {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/geocode/reverse?lat=${lat}&lng=${lng}`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("reverseGeocode error:", error);
    return null;
  }
}

export async function fetchConversationMessages(interventionId: string) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/messages?interventionId=${encodeURIComponent(interventionId)}`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("fetchConversationMessages error:", error);
    return null;
  }
}

export async function sendInterventionMessage(
  interventionId: string,
  content: string,
  senderRole: "CLIENT" | "MECHANIC" = "CLIENT"
) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interventionId, content, senderRole }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.success ? json.data : null;
  } catch (error) {
    console.warn("sendInterventionMessage error:", error);
    return null;
  }
}

