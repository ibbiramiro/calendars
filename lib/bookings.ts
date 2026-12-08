export interface BookingItem {
  form_id: number;
  waktu_mulai?: string | null;
  waktu_selesai?: string | null;
  tanggal_mulai?: string | null;
  tanggal_selesai?: string | null;
  jam?: string | null;
  email_pengisi?: string | null;
  nama_pengisi?: string | null;
  pic?: string | null;
  status_binusian?: string | null;
  binusian_id?: string | null;
  email_konfirmasi?: string | null;
  telepon?: string | null;
  kebutuhan_ruangan?: string | null;
  jumlah_peserta?: number | null;
  jenis_ruangan?: string | null;
  nama_kegiatan?: string | null;
  ruangan?: string | null;
  peralatan?: string | null;
  jenis_kegiatan?: string | null;
  status_booking?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SyncLogItem {
  id: number;
  synced_at: string;
  total_received: number;
  total_upserted: number;
  status: string;
  message: string;
  execution_time_ms: number;
}

export interface BookingFilterState {
  searchQuery?: string;
  selectedRoom?: string;
  selectedPic?: string;
  selectedDate?: string;
}

/**
 * Mengembalikan tanggal hari ini dalam format YYYY-MM-DD sesuai zona waktu Asia/Jakarta (WIB).
 */
export function getTodayJakarta(referenceDate: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(referenceDate);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";

  return `${year}-${month}-${day}`;
}

/**
 * Memvalidasi dan menormalisasi string tanggal pelaksanaan ke format YYYY-MM-DD.
 * Mengembalikan null jika kosong, "-", atau tidak valid.
 */
export function normalizeBookingDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "-") return null;

  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));

  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return `${match[1]}-${match[2]}-${match[3]}`;
}

/**
 * Mengekstrak menit mulai dari kolom jam (mis. "08:30 - 10:00" -> 510) untuk pengurutan kronologis.
 */
export function parseStartMinutes(jam: string | null | undefined): number {
  if (!jam) return Number.MAX_SAFE_INTEGER;
  const match = jam.match(/(\d{1,2})[:.](\d{2})/);
  if (!match) return Number.MAX_SAFE_INTEGER;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return Number.MAX_SAFE_INTEGER;
  }

  return hours * 60 + minutes;
}

/**
 * Mengekstrak waktu mulai dan selesai (HH:MM) dari string kolom jam.
 */
export function parseJamRange(
  jam: string | null | undefined
): { start: string; end: string } | null {
  if (!jam) return null;
  const matches = Array.from(jam.matchAll(/(\d{1,2})[:.](\d{2})/g));
  if (matches.length === 0) return null;

  const formatPart = (m: RegExpMatchArray): string | null => {
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return null;
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  };

  const start = formatPart(matches[0]);
  if (!start) return null;

  let end = matches[1] ? formatPart(matches[1]) : null;
  if (!end) {
    // Jika hanya ada jam mulai, default durasi 1 jam (maks 23:59)
    const [h, min] = start.split(":").map(Number);
    const endMinutes = Math.min(h * 60 + min + 60, 23 * 60 + 59);
    end = `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
  }

  return { start, end };
}

export function getBookingRoom(item: Pick<BookingItem, "ruangan" | "jenis_ruangan">): string {
  const raw = (item.ruangan || item.jenis_ruangan || "").trim();
  return raw === "-" ? "" : raw;
}

/**
 * Memecah string ruangan yang dipisahkan koma menjadi array nama ruangan unik yang bersih.
 */
export function parseRoomList(roomStr: string | null | undefined): string[] {
  if (!roomStr) return [];
  const parts = roomStr
    .split(",")
    .map((r) => r.trim())
    .filter((r) => r.length > 0 && r !== "-");
  return Array.from(new Set(parts));
}

/**
 * Memecah string jam yang dipisahkan titik koma (;) menjadi array slot jam.
 */
export function parseJamSlots(jam: string | null | undefined): string[] {
  if (!jam) return [];
  const trimmed = jam.trim();
  if (!trimmed || trimmed === "-") return [];
  return trimmed
    .split(";")
    .map((slot) => slot.trim())
    .filter((slot) => slot.length > 0 && slot !== "-");
}

/**
 * Mengubah teks nama menjadi Title Case yang konsisten (mis. "JOHN DOE" -> "John Doe").
 */
export function formatTitleCase(name: string | null | undefined): string {
  if (!name) return "";
  const cleaned = name.trim().replace(/\s+/g, " ");
  if (!cleaned || cleaned === "-") return "";
  return cleaned
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Menambahkan N hari pada tanggal YYYY-MM-DD dan mengembalikan YYYY-MM-DD.
 */
export function addDaysToDateString(dateStr: string, days: number): string {
  const normalized = normalizeBookingDate(dateStr);
  if (!normalized) return dateStr;
  const [year, month, day] = normalized.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

/**
 * Memformat tanggal YYYY-MM-DD menjadi format Indonesia lengkap (mis. "Selasa, 8 Des 2026").
 */
export function formatIndonesianDate(value: string | null | undefined): string {
  const normalized = normalizeBookingDate(value);
  if (!normalized) return "-";
  const [year, month, day] = normalized.split("-").map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dateObj);

  return formatted.replace(/\./g, "");
}

export function getBookingPic(item: Pick<BookingItem, "pic" | "nama_pengisi">): string {
  return formatTitleCase(item.pic || item.nama_pengisi);
}

/**
 * Menyaring hanya booking dengan tanggal pelaksanaan valid >= hari ini (WIB)
 * dan mengurutkannya secara kronologis (tanggal terdekat lalu jam mulai).
 */
export function prepareUpcomingBookings(
  bookings: BookingItem[],
  todayDate: string = getTodayJakarta()
): BookingItem[] {
  return bookings
    .filter((item) => {
      const dateStr = normalizeBookingDate(item.tanggal_mulai);
      return dateStr !== null && dateStr >= todayDate;
    })
    .slice()
    .sort((a, b) => {
      const dateA = normalizeBookingDate(a.tanggal_mulai) ?? "";
      const dateB = normalizeBookingDate(b.tanggal_mulai) ?? "";
      if (dateA !== dateB) {
        return dateA.localeCompare(dateB);
      }

      const timeDiff = parseStartMinutes(a.jam) - parseStartMinutes(b.jam);
      if (timeDiff !== 0) {
        return timeDiff;
      }

      const jamA = (a.jam || "").trim();
      const jamB = (b.jam || "").trim();
      if (jamA !== jamB) {
        return jamA.localeCompare(jamB);
      }

      return a.form_id - b.form_id;
    });
}

/**
 * Memeriksa apakah sebuah booking cocok dengan filter aktif (ruangan, PIC, tanggal, pencarian teks).
 */
export function matchesBookingFilters(
  item: BookingItem,
  filters: BookingFilterState
): boolean {
  const itemRoom = getBookingRoom(item);
  const itemRooms = parseRoomList(itemRoom);
  const itemPic = getBookingPic(item);
  const itemDate = normalizeBookingDate(item.tanggal_mulai);

  if (
    filters.selectedRoom &&
    filters.selectedRoom !== "ALL" &&
    !itemRooms.includes(filters.selectedRoom)
  ) {
    return false;
  }

  if (filters.selectedPic && filters.selectedPic !== "ALL" && itemPic !== filters.selectedPic) {
    return false;
  }

  if (filters.selectedDate && itemDate !== filters.selectedDate) {
    return false;
  }

  const trimmedQuery = (filters.searchQuery || "").trim().toLowerCase();
  if (!trimmedQuery) {
    return true;
  }

  const matchId = String(item.form_id).includes(trimmedQuery);
  const matchKegiatan = (item.nama_kegiatan || "").toLowerCase().includes(trimmedQuery);
  const matchJenisKegiatan = (item.jenis_kegiatan || "").toLowerCase().includes(trimmedQuery);
  const matchPic = (item.pic || "").toLowerCase().includes(trimmedQuery);
  const matchPengisi = (item.nama_pengisi || "").toLowerCase().includes(trimmedQuery);
  const matchEmail = (item.email_konfirmasi || item.email_pengisi || "").toLowerCase().includes(trimmedQuery);
  const matchRuangan = itemRoom.toLowerCase().includes(trimmedQuery);
  const matchBinusian = (item.binusian_id || "").toLowerCase().includes(trimmedQuery);

  return (
    matchId ||
    matchKegiatan ||
    matchJenisKegiatan ||
    matchPic ||
    matchPengisi ||
    matchEmail ||
    matchRuangan ||
    matchBinusian
  );
}

/**
 * Membandingkan judul dan subjudul kegiatan (abaikan spasi berlebih & huruf besar/kecil).
 */
export function getActivityDisplay(
  namaKegiatan: string | null | undefined,
  jenisKegiatan: string | null | undefined
): { title: string; subtitle: string | null } {
  const cleanTitle = (namaKegiatan || "").trim();
  const cleanSubtitle = (jenisKegiatan || "").trim();

  if (!cleanTitle) {
    return {
      title: cleanSubtitle || "-",
      subtitle: null,
    };
  }

  const normTitle = cleanTitle.replace(/\s+/g, " ").toLowerCase();
  const normSubtitle = cleanSubtitle.replace(/\s+/g, " ").toLowerCase();

  if (!cleanSubtitle || normSubtitle === "-" || normSubtitle === normTitle) {
    return {
      title: cleanTitle,
      subtitle: null,
    };
  }

  return {
    title: cleanTitle,
    subtitle: cleanSubtitle,
  };
}

/**
 * Membangun URL endpoint .ics dengan query parameter filter aktif jika ada.
 */
export function buildCalendarExportUrl(filters: BookingFilterState): string {
  const params = new URLSearchParams();
  const q = (filters.searchQuery || "").trim();
  if (q) params.set("q", q);
  if (filters.selectedRoom && filters.selectedRoom !== "ALL") params.set("room", filters.selectedRoom);
  if (filters.selectedPic && filters.selectedPic !== "ALL") params.set("pic", filters.selectedPic);
  if (filters.selectedDate) params.set("date", filters.selectedDate);

  const queryString = params.toString();
  return queryString ? `/api/calendar?${queryString}` : "/api/calendar";
}
