"use client";

import { useMemo, useState } from "react";
import BookingTable from "@/app/components/BookingTable";
import {
  BookingItem,
  SyncLogItem,
  buildCalendarExportUrl,
  getBookingRoom,
  matchesBookingFilters,
  parseRoomList,
  prepareUpcomingBookings,
} from "@/lib/bookings";

interface BookingDashboardProps {
  initialBookings: BookingItem[];
  latestSync: SyncLogItem | null;
  connectionError: string | null;
  todayDate: string;
}

export default function BookingDashboard({
  initialBookings,
  latestSync,
  connectionError,
  todayDate,
}: BookingDashboardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("ALL");
  const [selectedPic, setSelectedPic] = useState("ALL");
  const [selectedDate, setSelectedDate] = useState("");

  // Dataset utama: hanya data hari ini & mendatang (WIB), terurut kronologis
  const activeBookings = useMemo(
    () => prepareUpcomingBookings(initialBookings, todayDate),
    [initialBookings, todayDate]
  );

  // Hasil setelah filter multi-kriteria diterapkan
  const filteredBookings = useMemo(
    () =>
      activeBookings.filter((item) =>
        matchesBookingFilters(item, {
          searchQuery,
          selectedRoom,
          selectedPic,
          selectedDate,
        })
      ),
    [activeBookings, searchQuery, selectedRoom, selectedPic, selectedDate]
  );

  const totalBookings = filteredBookings.length;
  const uniqueRooms = useMemo(() => {
    const rooms = new Set<string>();
    for (const b of filteredBookings) {
      for (const r of parseRoomList(getBookingRoom(b))) {
        rooms.add(r);
      }
    }
    return rooms.size;
  }, [filteredBookings]);

  const totalActiveRooms = useMemo(() => {
    const rooms = new Set<string>();
    for (const b of activeBookings) {
      for (const r of parseRoomList(getBookingRoom(b))) {
        rooms.add(r);
      }
    }
    return rooms.size;
  }, [activeBookings]);

  const isFiltered =
    Boolean(searchQuery.trim()) ||
    selectedRoom !== "ALL" ||
    selectedPic !== "ALL" ||
    selectedDate !== "";

  const calendarHref = useMemo(
    () =>
      buildCalendarExportUrl({
        searchQuery,
        selectedRoom,
        selectedPic,
        selectedDate,
      }),
    [searchQuery, selectedRoom, selectedPic, selectedDate]
  );

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedRoom("ALL");
    setSelectedPic("ALL");
    setSelectedDate("");
  };

  return (
    <main
      style={{
        maxWidth: "1280px",
        margin: "0 auto",
        padding: "40px 24px",
        fontFamily: "Segoe UI, -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
      }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: "1px solid #e5e7eb",
          paddingBottom: "24px",
          marginBottom: "32px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <h1
              style={{
                fontSize: "28px",
                fontWeight: "700",
                color: "#111827",
                margin: "0 0 6px 0",
              }}
            >
              Room Booking Dashboard (Excel to Supabase)
            </h1>
            <p style={{ color: "#6b7280", margin: 0, fontSize: "15px" }}>
              Memantau data peminjaman ruangan yang disinkronkan otomatis dari Microsoft Office Scripts ke Supabase.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <a
              href={calendarHref}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                textDecoration: "none",
                boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              }}
            >
              📅 Sinkronkan ke Google / Outlook (.ics)
            </a>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                borderRadius: "20px",
                fontSize: "13px",
                fontWeight: "600",
                backgroundColor: !connectionError ? "#def7ec" : "#fde8e8",
                color: !connectionError ? "#03543f" : "#9b1c1c",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: !connectionError ? "#31c48d" : "#f05252",
                }}
              />
              {!connectionError ? "Database Supabase Aktif" : "Menunggu Konfigurasi"}
            </span>
          </div>
        </div>
      </header>

      {/* Kartu Ringkasan Statistik */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "16px",
          marginBottom: "32px",
        }}
      >
        <div
          style={{
            padding: "20px",
            borderRadius: "10px",
            backgroundColor: "#f9fafb",
            border: "1px solid #e5e7eb",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              color: "#6b7280",
              fontWeight: "600",
              textTransform: "uppercase",
            }}
          >
            Total Booking
          </span>
          <div style={{ fontSize: "30px", fontWeight: "800", color: "#1f2937", marginTop: "8px" }}>
            {totalBookings}
          </div>
          <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
            {isFiltered
              ? `dari ${activeBookings.length} jadwal mendatang`
              : "Jadwal hari ini & mendatang"}
          </div>
        </div>

        <div
          style={{
            padding: "20px",
            borderRadius: "10px",
            backgroundColor: "#f9fafb",
            border: "1px solid #e5e7eb",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              color: "#6b7280",
              fontWeight: "600",
              textTransform: "uppercase",
            }}
          >
            Ruangan Digunakan
          </span>
          <div style={{ fontSize: "30px", fontWeight: "800", color: "#2563eb", marginTop: "8px" }}>
            {uniqueRooms}
          </div>
          <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
            {isFiltered
              ? `dari ${totalActiveRooms} ruangan terjadwal`
              : "Ruangan aktif terjadwal"}
          </div>
        </div>

        <div
          style={{
            padding: "20px",
            borderRadius: "10px",
            backgroundColor: "#f9fafb",
            border: "1px solid #e5e7eb",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              color: "#6b7280",
              fontWeight: "600",
              textTransform: "uppercase",
            }}
          >
            Sinkronisasi Terakhir
          </span>
          <div
            style={{
              fontSize: "14px",
              fontWeight: "600",
              color: latestSync?.status === "success" ? "#059669" : "#6b7280",
              marginTop: "12px",
            }}
          >
            {latestSync ? (
              <>
                {new Date(latestSync.synced_at).toLocaleString("id-ID", {
                  timeZone: "Asia/Jakarta",
                })}
                <div
                  style={{
                    fontSize: "12px",
                    color: "#6b7280",
                    fontWeight: "normal",
                    marginTop: "4px",
                  }}
                >
                  {latestSync.total_upserted} baris diproses ({latestSync.execution_time_ms} ms)
                </div>
              </>
            ) : (
              "Belum ada log sync"
            )}
          </div>
        </div>
      </section>

      {/* Info Status / Error */}
      {connectionError && (
        <div
          style={{
            padding: "16px",
            borderRadius: "8px",
            backgroundColor: "#fff8f1",
            border: "1px solid #fed7aa",
            marginBottom: "32px",
            color: "#9a3412",
          }}
        >
          <h4 style={{ margin: "0 0 6px 0", fontSize: "15px", fontWeight: "700" }}>
            Pemberitahuan:
          </h4>
          <p style={{ margin: 0, fontSize: "14px" }}>
            {connectionError}. Pastikan <code>SUPABASE_URL</code> dan{" "}
            <code>SUPABASE_SERVICE_ROLE_KEY</code> sudah dimasukkan di Vercel atau{" "}
            <code>.env.local</code>.
          </p>
        </div>
      )}

      {/* Tabel Booking Interaktif */}
      <BookingTable
        activeBookings={activeBookings}
        filteredBookings={filteredBookings}
        todayDate={todayDate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedRoom={selectedRoom}
        onRoomChange={setSelectedRoom}
        selectedPic={selectedPic}
        onPicChange={setSelectedPic}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        onResetFilters={handleResetFilters}
      />
    </main>
  );
}
