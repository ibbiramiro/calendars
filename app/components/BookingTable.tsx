"use client";

import { useMemo } from "react";
import {
  BookingItem,
  getActivityDisplay,
  getBookingPic,
  getBookingRoom,
  normalizeBookingDate,
} from "@/lib/bookings";

interface BookingTableProps {
  activeBookings: BookingItem[];
  filteredBookings: BookingItem[];
  todayDate: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedRoom: string;
  onRoomChange: (value: string) => void;
  selectedPic: string;
  onPicChange: (value: string) => void;
  selectedDate: string;
  onDateChange: (value: string) => void;
  onResetFilters: () => void;
}

export default function BookingTable({
  activeBookings,
  filteredBookings,
  todayDate,
  searchQuery,
  onSearchChange,
  selectedRoom,
  onRoomChange,
  selectedPic,
  onPicChange,
  selectedDate,
  onDateChange,
  onResetFilters,
}: BookingTableProps) {
  // Daftar ruangan unik beserta jumlah booking dari data aktif (hari ini ke depan)
  const roomOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of activeBookings) {
      const room = getBookingRoom(item);
      if (room) {
        counts.set(room, (counts.get(room) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([room, count]) => ({ room, count }))
      .sort((a, b) => a.room.localeCompare(b.room, "id", { sensitivity: "base" }));
  }, [activeBookings]);

  // Daftar peminjam / PIC unik dari data aktif (hari ini ke depan)
  const picOptions = useMemo(() => {
    const pics = new Set<string>();
    for (const item of activeBookings) {
      const pic = getBookingPic(item);
      if (pic) {
        pics.add(pic);
      }
    }
    return Array.from(pics).sort((a, b) => a.localeCompare(b, "id", { sensitivity: "base" }));
  }, [activeBookings]);

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
      selectedRoom !== "ALL" ||
      selectedPic !== "ALL" ||
      selectedDate !== ""
  );

  const controlStyle: React.CSSProperties = {
    height: "38px",
    padding: "0 12px",
    borderRadius: "6px",
    border: "1px solid #d1d5db",
    fontSize: "13px",
    backgroundColor: "#ffffff",
    color: "#374151",
    outline: "none",
    boxSizing: "border-box",
    width: "100%",
  };

  return (
    <section
      style={{
        backgroundColor: "#ffffff",
        borderRadius: "10px",
        border: "1px solid #e5e7eb",
        overflow: "hidden",
      }}
    >
      <style>{`
        .booking-filter-grid {
          display: grid;
          grid-template-columns: minmax(220px, 1.8fr) minmax(170px, 1fr) minmax(170px, 1fr) 155px auto;
          gap: 10px;
          align-items: center;
        }
        @media (max-width: 1024px) {
          .booking-filter-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .booking-filter-search {
            grid-column: 1 / -1;
          }
        }
        @media (max-width: 640px) {
          .booking-filter-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Bilah Pencarian & Filter Multi-Kriteria */}
      <div
        style={{
          padding: "18px 24px",
          borderBottom: "1px solid #e5e7eb",
          backgroundColor: "#fafbfc",
        }}
      >
        <div className="booking-filter-grid">
          {/* Input Pencarian Teks */}
          <div className="booking-filter-search">
            <input
              type="text"
              aria-label="Cari kegiatan, ruangan, PIC, BINUSIAN ID, atau ID"
              placeholder="🔍 Cari kegiatan, ruangan, PIC, BINUSIAN ID, atau ID..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              style={{
                ...controlStyle,
                padding: "0 14px",
              }}
            />
          </div>

          {/* Filter Ruangan */}
          <select
            aria-label="Filter Ruangan"
            value={selectedRoom}
            onChange={(e) => onRoomChange(e.target.value)}
            style={controlStyle}
          >
            <option value="ALL">Semua Ruangan</option>
            {roomOptions.map(({ room, count }) => (
              <option key={room} value={room}>
                {room} ({count})
              </option>
            ))}
          </select>

          {/* Filter Orang yang Booking / PIC */}
          <select
            aria-label="Filter Peminjam / PIC"
            value={selectedPic}
            onChange={(e) => onPicChange(e.target.value)}
            style={controlStyle}
          >
            <option value="ALL">Semua Peminjam / PIC</option>
            {picOptions.map((pic) => (
              <option key={pic} value={pic}>
                {pic}
              </option>
            ))}
          </select>

          {/* Filter Tanggal Pelaksanaan */}
          <input
            type="date"
            aria-label="Filter Tanggal Pelaksanaan"
            title="Filter tanggal pelaksanaan (hari ini ke depan)"
            min={todayDate}
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            style={{
              ...controlStyle,
              cursor: "pointer",
            }}
          />

          {/* Tombol Reset Filter */}
          <button
            type="button"
            onClick={onResetFilters}
            disabled={!hasActiveFilter}
            style={{
              height: "38px",
              padding: "0 14px",
              borderRadius: "6px",
              border: hasActiveFilter ? "1px solid #fecaca" : "1px solid #e5e7eb",
              backgroundColor: hasActiveFilter ? "#fee2e2" : "#f3f4f6",
              color: hasActiveFilter ? "#991b1b" : "#9ca3af",
              fontSize: "12px",
              fontWeight: "600",
              cursor: hasActiveFilter ? "pointer" : "default",
              whiteSpace: "nowrap",
            }}
          >
            Reset Filter
          </button>
        </div>

        <div
          style={{
            marginTop: "10px",
            fontSize: "12px",
            color: "#6b7280",
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            justifyContent: "space-between",
          }}
        >
          <span>
            Menampilkan <strong>{filteredBookings.length}</strong> dari{" "}
            {activeBookings.length} peminjaman mendatang
          </span>
          {searchQuery.trim() && <span>Hasil untuk: &quot;{searchQuery.trim()}&quot;</span>}
        </div>
      </div>

      {/* Tabel Data */}
      {filteredBookings.length === 0 ? (
        <div style={{ padding: "50px 24px", textAlign: "center", color: "#6b7280" }}>
          <p style={{ margin: 0, fontSize: "15px" }}>
            {activeBookings.length === 0
              ? "Belum ada jadwal peminjaman ruangan untuk hari ini atau mendatang."
              : "Tidak ada peminjaman yang cocok dengan filter pencarian."}
          </p>
          {activeBookings.length > 0 && (
            <p style={{ margin: "8px 0 0 0", fontSize: "13px", color: "#9ca3af" }}>
              Coba ubah kata kunci atau klik Reset Filter di atas.
            </p>
          )}
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: "#f9fafb",
                  color: "#4b5563",
                  borderBottom: "1px solid #e5e7eb",
                  whiteSpace: "nowrap",
                }}
              >
                <th style={{ padding: "12px 14px" }}>ID</th>
                <th style={{ padding: "12px 14px" }}>Nama Kegiatan</th>
                <th style={{ padding: "12px 14px" }}>Ruangan</th>
                <th style={{ padding: "12px 14px" }}>Pelaksanaan</th>
                <th style={{ padding: "12px 14px" }}>Jam</th>
                <th style={{ padding: "12px 14px" }}>Peminjam / PIC</th>
                <th style={{ padding: "12px 14px" }}>BINUSIAN ID</th>
                <th style={{ padding: "12px 14px", textAlign: "center" }}>Peserta</th>
                <th style={{ padding: "12px 14px" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((item) => {
                const { title, subtitle } = getActivityDisplay(
                  item.nama_kegiatan,
                  item.jenis_kegiatan
                );
                const itemRoom = getBookingRoom(item);
                const itemDate = normalizeBookingDate(item.tanggal_mulai);
                const isToday = itemDate === todayDate;

                return (
                  <tr key={item.form_id} style={{ borderBottom: "1px solid #f3f4f6" }}>
                    <td style={{ padding: "12px 14px", fontWeight: "700", color: "#2563eb" }}>
                      #{item.form_id}
                    </td>
                    <td
                      style={{
                        padding: "12px 14px",
                        fontWeight: "600",
                        color: "#111827",
                        maxWidth: "260px",
                      }}
                    >
                      <div>{title}</div>
                      {subtitle && (
                        <div
                          style={{
                            fontSize: "11px",
                            fontWeight: "400",
                            color: "#6b7280",
                            marginTop: "2px",
                          }}
                        >
                          {subtitle}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          backgroundColor: "#eff6ff",
                          color: "#1e40af",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: "600",
                        }}
                      >
                        {itemRoom || "-"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#374151", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                        <span>{itemDate || "-"}</span>
                        {isToday && (
                          <span
                            style={{
                              backgroundColor: "#dcfce7",
                              color: "#166534",
                              padding: "2px 8px",
                              borderRadius: "9999px",
                              fontSize: "11px",
                              fontWeight: "600",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            Hari Ini
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#374151", whiteSpace: "nowrap" }}>
                      {item.jam || "-"}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ fontWeight: "500", color: "#111827" }}>
                        {item.pic || item.nama_pengisi || "-"}
                      </div>
                      <div style={{ fontSize: "11px", color: "#9ca3af" }}>
                        {item.email_konfirmasi || item.email_pengisi || "-"}
                      </div>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#4b5563" }}>
                      {item.binusian_id || "-"}
                      {item.status_binusian && (
                        <div style={{ fontSize: "11px", color: "#6b7280" }}>
                          {item.status_binusian}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "12px 14px",
                        color: "#374151",
                        textAlign: "center",
                      }}
                    >
                      {item.jumlah_peserta ?? "-"}
                    </td>
                    <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          backgroundColor: "#ecfdf5",
                          color: "#065f46",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: "600",
                        }}
                      >
                        {item.status_booking || "Tersimpan"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
