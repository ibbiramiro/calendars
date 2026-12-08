import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import {
  BookingItem,
  getBookingRoom,
  getTodayJakarta,
  matchesBookingFilters,
  normalizeBookingDate,
  parseJamRange,
  prepareUpcomingBookings,
} from "@/lib/bookings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Helper format tanggal ke format ICS UTC: YYYYMMDDTHHMMSSZ
 */
function toIcsDate(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;

  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/**
 * Menambahkan N hari pada string tanggal YYYY-MM-DD dan mengembalikan format YYYYMMDD.
 */
function toAllDayIcsDate(dateStr: string, addDays = 0): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + addDays));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${dd}`;
}

/**
 * Menghasilkan properti DTSTART dan DTEND iCalendar berdasarkan tanggal pelaksanaan & jam (WIB).
 */
function getEventDateLines(b: BookingItem): { dtStart: string; dtEnd: string } | null {
  const startDate = normalizeBookingDate(b.tanggal_mulai);
  if (!startDate) return null;

  const parsedEndDate = normalizeBookingDate(b.tanggal_selesai);
  const endDate = parsedEndDate && parsedEndDate >= startDate ? parsedEndDate : startDate;

  const jamRange = parseJamRange(b.jam);
  if (jamRange) {
    const startIso = `${startDate}T${jamRange.start}:00+07:00`;
    let endIso = `${endDate}T${jamRange.end}:00+07:00`;

    // Pastikan waktu selesai selalu setelah waktu mulai
    if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      const plusOneHour = new Date(new Date(startIso).getTime() + 60 * 60 * 1000);
      endIso = plusOneHour.toISOString();
    }

    const startIcs = toIcsDate(startIso);
    const endIcs = toIcsDate(endIso);
    if (startIcs && endIcs) {
      return {
        dtStart: `DTSTART:${startIcs}`,
        dtEnd: `DTEND:${endIcs}`,
      };
    }
  }

  // Fallback jika jam tidak tersedia tetapi waktu_mulai & waktu_selesai valid
  const fallbackStart = toIcsDate(b.waktu_mulai);
  const fallbackEnd = toIcsDate(b.waktu_selesai);
  if (fallbackStart && fallbackEnd) {
    return {
      dtStart: `DTSTART:${fallbackStart}`,
      dtEnd: `DTEND:${fallbackEnd}`,
    };
  }

  // Fallback all-day event untuk booking bertanggal tanpa jam
  return {
    dtStart: `DTSTART;VALUE=DATE:${toAllDayIcsDate(startDate, 0)}`,
    dtEnd: `DTEND;VALUE=DATE:${toAllDayIcsDate(endDate, 1)}`,
  };
}

/**
 * Escape teks sesuai spesifikasi RFC 5545 (iCalendar)
 */
function escapeIcsText(str: string | null | undefined): string {
  if (!str) return "";
  return str
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export async function GET(req: NextRequest) {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return new NextResponse("Supabase client belum terkonfigurasi.", { status: 500 });
  }

  try {
    const todayJakarta = getTodayJakarta();

    // Ambil hanya data peminjaman hari ini & mendatang (Asia/Jakarta)
    const { data: rawBookings, error } = await supabase
      .from("room_bookings")
      .select("*")
      .not("tanggal_mulai", "is", null)
      .gte("tanggal_mulai", todayJakarta)
      .order("tanggal_mulai", { ascending: true })
      .order("jam", { ascending: true, nullsFirst: false })
      .order("form_id", { ascending: true })
      .limit(500);

    if (error) {
      console.error("[iCalendar Export Error]:", error);
      return new NextResponse("Gagal mengambil data dari database.", { status: 500 });
    }

    const upcomingBookings = prepareUpcomingBookings(
      (rawBookings as BookingItem[]) || [],
      todayJakarta
    );

    // Terapkan filter opsional dari dashboard jika ada (q, room, pic, date)
    const params = req.nextUrl.searchParams;
    const searchQuery = params.get("q") || "";
    const selectedRoom = params.get("room") || "ALL";
    const selectedPic = params.get("pic") || "ALL";
    const selectedDate = normalizeBookingDate(params.get("date")) || "";

    const filteredBookings = upcomingBookings.filter((item) =>
      matchesBookingFilters(item, {
        searchQuery,
        selectedRoom,
        selectedPic,
        selectedDate,
      })
    );

    // Bangun dokumen iCalendar (RFC 5545)
    const nowIcs = toIcsDate(new Date().toISOString());
    const events: string[] = [];

    for (const b of filteredBookings) {
      const dateLines = getEventDateLines(b);
      if (!dateLines) continue;

      const roomName = getBookingRoom(b) || "Ruangan";
      const summary = escapeIcsText(`${b.nama_kegiatan || "Peminjaman Ruangan"} - ${roomName}`);
      const location = escapeIcsText(roomName);
      const description = escapeIcsText(
        `PIC: ${b.pic || b.nama_pengisi || "-"}\n` +
          `BINUSIAN ID: ${b.binusian_id || "-"}\n` +
          `Kontak: ${b.telepon || b.email_konfirmasi || "-"}\n` +
          `Peserta: ${b.jumlah_peserta || 0} orang\n` +
          `Peralatan: ${b.peralatan || "-"}\n` +
          `Status: ${b.status_booking || "Confirmed"}`
      );

      events.push(
        [
          "BEGIN:VEVENT",
          `UID:booking-${b.form_id}@calendar-sync`,
          `DTSTAMP:${nowIcs}`,
          dateLines.dtStart,
          dateLines.dtEnd,
          `SUMMARY:${summary}`,
          `LOCATION:${location}`,
          `DESCRIPTION:${description}`,
          `STATUS:${b.status_booking?.toLowerCase().includes("batal") ? "CANCELLED" : "CONFIRMED"}`,
          "END:VEVENT",
        ].join("\r\n")
      );
    }

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Calendar Room Booking System//ID",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:Jadwal Peminjaman Ruangan",
      "X-WR-TIMEZONE:Asia/Jakarta",
      ...events,
      "END:VCALENDAR",
    ].join("\r\n");

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'inline; filename="room-bookings.ics"',
        "Cache-Control": "public, max-age=0, must-revalidate",
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return new NextResponse(msg, { status: 500 });
  }
}
