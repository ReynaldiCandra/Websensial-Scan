// Kategori bisnis yang dipetakan ke OSM tag (shop=*, amenity=*, dst).
// Ditambah manual sesuai jenis bisnis lokal yang biasa jadi target agency.
export const BUSINESS_CATEGORIES = [
  { label: "Restoran / Rumah Makan", osmTag: "amenity=restaurant" },
  { label: "Kafe", osmTag: "amenity=cafe" },
  { label: "Salon / Barbershop", osmTag: "shop=hairdresser" },
  { label: "Bengkel", osmTag: "shop=car_repair" },
  { label: "Klinik / Dokter", osmTag: "amenity=clinic" },
  { label: "Apotek", osmTag: "amenity=pharmacy" },
  { label: "Toko Bangunan", osmTag: "shop=hardware" },
  { label: "Butik / Fashion", osmTag: "shop=clothes" },
  { label: "Percetakan", osmTag: "shop=copyshop" },
  { label: "Fotografi / Studio", osmTag: "shop=photo" },
  { label: "Gym / Fitness", osmTag: "leisure=fitness_centre" },
  { label: "Hotel / Penginapan", osmTag: "tourism=hotel" },
  { label: "Toko Furniture", osmTag: "shop=furniture" },
  { label: "Bengkel Las / Konveksi", osmTag: "craft=metal_construction" },
] as const;

export const PIPELINE_COLUMNS = [
  { key: "baru", label: "Baru", color: "#8b5cf6" },
  { key: "ditawari", label: "Ditawari", color: "#60a5fa" },
  { key: "nego", label: "Nego", color: "#fbbf24" },
  { key: "closing", label: "Closing", color: "#34d399" },
  { key: "gagal", label: "Gagal", color: "#f87171" },
] as const;

export const SERVICE_TYPE_LABELS: Record<string, string> = {
  website: "Website",
  meta_ads: "Meta Ads",
  google_ads: "Google Ads",
  bundle: "Bundle",
};

export const SIDEBAR_NAV = [
  { href: "/", label: "Dashboard", icon: "LayoutDashboard" },
  { href: "/prospecting", label: "Prospecting", icon: "Search" },
  { href: "/prospects", label: "Prospects", icon: "Users" },
  { href: "/templates", label: "WA Templates", icon: "MessageSquare" },
  { href: "/invoices", label: "Invoices", icon: "Receipt" },
  { href: "/settings", label: "Settings", icon: "Settings" },
] as const;
