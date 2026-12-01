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

// ===========================================================================
// AUTHENTIFICATION STRICTE & SESSION COOKIE
// ===========================================================================
export interface AuthenticatedUser {
  id: string;
  role: "CLIENT" | "MECHANIC" | "ADMIN";
  phone: string;
  email?: string | null;
  firstName: string;
  lastName: string;
  clientProfile?: any;
  mechanicProfile?: any;
  adminAccount?: any;
}

export async function fetchCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/auth`, {
      cache: "no-store",
      credentials: "include",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.authenticated ? json.user : null;
  } catch {
    return null;
  }
}

export async function loginUser(params: {
  identifier: string;
  password: string;
  role?: "CLIENT" | "MECHANIC" | "ADMIN";
}): Promise<{ success: boolean; user?: AuthenticatedUser; error?: string }> {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "LOGIN",
        identifier: params.identifier,
        password: params.password,
        role: params.role,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return { success: false, error: json.error || "Échec de la connexion." };
    }
    return { success: true, user: json.user };
  } catch {
    return { success: false, error: "Serveur injoignable. Réessayez." };
  }
}

export async function registerClient(params: {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  password: string;
}): Promise<{ success: boolean; user?: AuthenticatedUser; error?: string }> {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "REGISTER_CLIENT",
        ...params,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return { success: false, error: json.error || "Impossible de créer le compte." };
    }
    return { success: true, user: json.user };
  } catch {
    return { success: false, error: "Serveur injoignable. Réessayez." };
  }
}

export async function registerMechanic(params: {
  firstName: string;
  lastName: string;
  businessName?: string;
  phone: string;
  email?: string;
  password: string;
  experienceYears?: number;
  interventionZone?: string;
  specialties?: string[];
  documents?: Array<{ type: string; fileName: string; fileBase64?: string; status?: string }>;
}): Promise<{ success: boolean; user?: AuthenticatedUser; error?: string; message?: string }> {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "REGISTER_MECHANIC",
        ...params,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return { success: false, error: json.error || "Impossible de soumettre le dossier." };
    }
    return { success: true, user: json.user, message: json.message };
  } catch {
    return { success: false, error: "Serveur injoignable. Réessayez." };
  }
}

export async function logoutUser(): Promise<void> {
  try {
    const base = getApiBase();
    await fetch(`${base}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ action: "LOGOUT" }),
    });
  } catch {}
}

export async function updateClientProfileData(data: {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  address?: string;
}) {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/client`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchPlatformConfig(): Promise<{
  commissionRate: number;
  diagnosticFees: Record<string, number>;
} | null> {
  try {
    const base = getApiBase();
    const res = await fetch(`${base}/api/config`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    return json.success ? json.data : null;
  } catch {
    return null;
  }
}

export async function uploadReplacementDocument(params: {
  documentId?: string;
  mechanicProfileId?: string;
  type: string;
  file: File;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const base = getApiBase();
    const formData = new FormData();
    if (params.documentId) formData.append("documentId", params.documentId);
    if (params.mechanicProfileId) formData.append("mechanicProfileId", params.mechanicProfileId);
    formData.append("type", params.type);
    formData.append("file", params.file);

    const res = await fetch(`${base}/api/documents`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return { success: false, error: json.error || "Erreur lors de l'envoi du document." };
    }
    return { success: true, data: json.data };
  } catch {
    return { success: false, error: "Erreur réseau lors de l'envoi du fichier." };
  }
}

