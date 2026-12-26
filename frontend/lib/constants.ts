import type { ReportStatus, ReportType } from "@/types";

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  not_operating: "Tidak Beroperasi",
  damaged_facility: "Fasilitas Rusak",
  incorrect_information: "Informasi Tidak Akurat",
  unavailable_water: "Air Tidak Tersedia",
  other: "Lainnya",
};

export const REPORT_TYPE_DESCRIPTIONS: Record<ReportType, string> = {
  not_operating: "Lokasi tutup permanen atau sementara tidak dapat diakses.",
  damaged_facility: "Keran, filter, tombol, atau wadah dispenser rusak.",
  incorrect_information: "Alamat, jam operasional, atau koordinat tidak sesuai.",
  unavailable_water: "Air habis atau aliran tidak keluar saat dikunjungi.",
  other: "Kendala lain terkait kebersihan atau kondisi fasilitas.",
};

export const REPORT_TYPES: ReportType[] = [
  "not_operating",
  "damaged_facility",
  "incorrect_information",
  "unavailable_water",
  "other",
];

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  pending: "Menunggu",
  in_progress: "Diproses",
  resolved: "Selesai",
  rejected: "Ditolak",
};

export const REPORT_STATUS_ORDER: ReportStatus[] = [
  "pending",
  "in_progress",
  "resolved",
  "rejected",
];

export const DEFAULT_MAP_CENTER: [number, number] = [-7.9666204, 112.6326321];
export const DEFAULT_MAP_ZOOM = 13;

export const COMMON_FACILITIES = [
  "Free Drinking Water",
  "Bottle Refill",
  "Public Access",
  "Cold & Normal Water",
  "Hot & Cold Water",
  "UV Filtration",
  "Wheelchair Accessible",
  "Shaded Area",
  "Paid Refill",
  "Indoor AC",
];

export const FACILITY_LABELS: Record<string, string> = {
  "Free Drinking Water": "Air Minum Gratis",
  "Bottle Refill": "Isi Ulang Botol",
  "Public Access": "Akses Umum",
  "Cold & Normal Water": "Air Dingin & Normal",
  "Hot & Cold Water": "Air Panas & Dingin",
  "Cold Water": "Air Dingin",
  "UV Filtration": "Filtrasi UV",
  "Wheelchair Accessible": "Ramah Kursi Roda",
  "Shaded Area": "Area Teduh",
  "Paid Refill": "Isi Ulang Berbayar",
  "Indoor AC": "Ruang Ber-AC",
  "Security Monitored": "Diawasi Keamanan",
  "Community Managed": "Dikelola Komunitas",
};
