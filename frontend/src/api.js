const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
async function request(url, options) {
  const response = await fetch(API_BASE + url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || data.detail || `Request failed (${response.status})`);
  }
  return data;
}
const api = {
  getDashboard: () => request("/api/dashboard/summary"),
  getMedicines: (params) => {
    const qs = new URLSearchParams();
    if (params?.category) qs.set("category", params.category);
    if (params?.status) qs.set("status", params.status);
    if (params?.q) qs.set("q", params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request(`/api/medicines${suffix}`);
  },
  searchMedicines: (query, limit = 16) => request(`/api/medicines/search?q=${encodeURIComponent(query)}&limit=${limit}`),
  getRecommendations: (id) => request(
    `/api/medicines/${id}/recommendations`
  ),
  lookupBarcode: (code) => request(
    `/api/medicines/barcode/${encodeURIComponent(code)}`
  ),
  createMedicine: (payload) => request("/api/medicines", {
    method: "POST",
    body: JSON.stringify(payload)
  }),
  updateMedicine: (id, payload) => request(`/api/medicines/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  }),
  deleteMedicine: (id) => request(`/api/medicines/${id}`, {
    method: "DELETE"
  }),
  getRacks: () => request("/api/racks"),
  getAvailableSlots: () => request("/api/racks/available-slots"),
  adjustStock: (payload) => request("/api/inventory/adjust", {
    method: "POST",
    body: JSON.stringify(payload)
  }),
  getMovements: (limit = 30) => request(`/api/inventory/movements?limit=${limit}`),
  getAlerts: () => request("/api/inventory/alerts"),
  getSales: () => request("/api/sales"),
  createSale: (payload) => request("/api/sales", {
    method: "POST",
    body: JSON.stringify(payload)
  })
};
function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(amount);
}
function formatDateShort(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso.includes("T") || iso.includes(" ") ? iso.replace(" ", "T") : `${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function formatDateTimeShort(iso) {
  if (!iso) return "\u2014";
  const d = new Date(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}
const MEDICINE_CATEGORIES = [
  "Analgesics & Fever",
  "Antibiotics",
  "Allergy & Cold",
  "Cardiac & Vascular",
  "Digestive Care",
  "Diabetes Care",
  "Vitamins & Supplements",
  "Eye Skin & First Aid"
];
const DOSAGE_FORMS = [
  "Tablet",
  "Capsule",
  "Syrup",
  "Drops",
  "Cream",
  "Sachet",
  "Inhaler",
  "Injection",
  "Powder"
];
export {
  DOSAGE_FORMS,
  MEDICINE_CATEGORIES,
  api,
  formatDateShort,
  formatDateTimeShort,
  formatINR
};
