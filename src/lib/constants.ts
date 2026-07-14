// Kategori bisnis yang dipetakan ke OSM tag (shop=*, amenity=*, office=*, dst).
// Ditambah manual sesuai jenis bisnis lokal yang biasa jadi target agency —
// termasuk kantor/perusahaan yang butuh company profile, bukan cuma toko fisik.
export const BUSINESS_CATEGORIES = [
  { label: "Restoran / Rumah Makan", osmTag: "amenity=restaurant" },
  { label: "Kafe", osmTag: "amenity=cafe" },
  { label: "Salon / Barbershop", osmTag: "shop=hairdresser" },
  { label: "Bengkel Motor/Mobil", osmTag: "shop=car_repair" },
  { label: "Showroom Mobil/Motor", osmTag: "shop=car" },
  { label: "Klinik / Dokter", osmTag: "amenity=clinic" },
  { label: "Klinik Hewan", osmTag: "amenity=veterinary" },
  { label: "Apotek", osmTag: "amenity=pharmacy" },
  { label: "Toko Bangunan", osmTag: "shop=hardware" },
  { label: "Butik / Fashion", osmTag: "shop=clothes" },
  { label: "Toko Elektronik", osmTag: "shop=electronics" },
  { label: "Percetakan", osmTag: "shop=copyshop" },
  { label: "Fotografi / Studio", osmTag: "shop=photo" },
  { label: "Gym / Fitness", osmTag: "leisure=fitness_centre" },
  { label: "Hotel / Penginapan", osmTag: "tourism=hotel" },
  { label: "Toko Furniture", osmTag: "shop=furniture" },
  { label: "Bengkel Las / Konveksi", osmTag: "craft=metal_construction" },
  { label: "Perusahaan / Company Profile", osmTag: "office=company" },
  { label: "Kantor Hukum / Notaris", osmTag: "office=lawyer" },
  { label: "Kantor Akuntan / Konsultan Pajak", osmTag: "office=accountant" },
  { label: "Arsitek / Kontraktor", osmTag: "office=architect" },
  { label: "Agen Properti", osmTag: "office=estate_agent" },
  { label: "Travel Agent / Biro Perjalanan", osmTag: "office=travel_agent" },
  { label: "Agensi Iklan / Marketing", osmTag: "office=advertising_agency" },
  { label: "Perusahaan IT / Software", osmTag: "office=it" },
  { label: "Coworking Space", osmTag: "office=coworking" },
  { label: "Sekolah", osmTag: "amenity=school" },
  { label: "TK / PAUD", osmTag: "amenity=kindergarten" },
  { label: "Bank / Koperasi", osmTag: "amenity=bank" },
  { label: "Minimarket / Toko Kelontong", osmTag: "shop=supermarket" },
] as const;

// Kota yang sering jadi target scan. "Kota lainnya" membuka input manual
// supaya tetap fleksibel untuk kota di luar daftar ini.
export const CITY_OPTIONS = [
  "Jakarta",
  "Bekasi",
  "Depok",
  "Bogor",
  "Tangerang",
  "Tangerang Selatan",
  "Karawang",
  "Bandung",
  "Cirebon",
  "Semarang",
  "Yogyakarta",
  "Surakarta",
  "Surabaya",
  "Malang",
  "Denpasar",
  "Medan",
  "Makassar",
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
