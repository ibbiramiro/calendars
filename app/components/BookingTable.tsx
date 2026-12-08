"use client";

import { useMemo, useState } from "react";
import BookingDetailModal from "@/app/components/BookingDetailModal";
import {
  BookingItem,
  addDaysToDateString,
  formatIndonesianDate,
  formatTitleCase,
  getActivityDisplay,
  getBookingPic,
  getBookingRoom,
  normalizeBookingDate,
  parseJamSlots,
  parseRoomList,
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
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);
  const tomorrowDate = useMemo(() => addDaysToDateString(todayDate, 1), [todayDate]);

  // Daftar ruangan unik (dipecah per ruangan jika dipisah koma) beserta jumlah booking aktif
  const roomOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of activeBookings) {
      for (const room of parseRoomList(getBookingRoom(item))) {
        counts.set(room, (counts.get(room) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([room, count]) => ({ room, count }))
      .sort((a, b) => a.room.localeCompare(b.room, "id", { sensitivity: "base" }));
  }, [activeBookings]);

  // Daftar peminjam / PIC unik (Title Case) dari data aktif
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

  const renderDateBadge = (isToday: boolean, isTomorrow: boolean) => {
    if (isToday) {
      return (
        <span
          style={{
            backgroundColor: "#dcfce7",
            color: "#166534",
            padding: "2px 8px",
            borderRadius: "9999px",
            fontSize: "11px",
            fontWeight: "600",
            border: "1px solid #bbf7d0",
            whiteSpace: "nowrap",
          }}
        >
          Hari Ini
        </span>
      );
    }
    if (isTomorrow) {
      return (
        <span
          style={{
            backgroundColor: "#fef3c7",
            color: "#92400e",
            padding: "2px 8px",
            borderRadius: "9999px",
            fontSize: "11px",
            fontWeight: "600",
            border: "1px solid #fde68a",
            whiteSpace: "nowrap",
          }}
        >
          Besok
        </span>
      );
    }
    return null;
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
        .booking-row {
          transition: background-color 0.15s ease;
          cursor: pointer;
        }
        .booking-row:hover {
          background-color: #f8fafc;
        }
        .booking-row-today {
          background-color: #f0fdf4;
        }
        .booking-row-today:hover {
          background-color: #e6faec;
        }
        .booking-detail-btn {
          padding: 6px 12px;
          border-radius: 6px;
          border: 1px solid #d1d5db;
          background-color: #ffffff;
          color: #374151;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
          white-space: nowrap;
        }
        .booking-detail-btn:hover {
          border-color: #2563eb;
          color: #2563eb;
          background-color: #eff6ff;
        }
        .booking-table-desktop {
          display: block;
        }
        .booking-cards-mobile {
          display: none;
        }
        @media (max-width: 1024px) {
          .booking-filter-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .booking-filter-search {
            grid-column: 1 / -1;
          }
        }
        @media (max-width: 768px) {
          .booking-table-desktop {
            display: none;
          }
          .booking-cards-mobile {
            display: grid;
            gap: 12px;
            padding: 16px;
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

      {/* Konten Tabel / Empty State */}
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
        <>
          {/* Tampilan Tabel Desktop (5 Kolom Inti, Bebas Horizontal Scroll) */}
          <div className="booking-table-desktop">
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
                    fontSize: "12px",
                    textTransform: "uppercase",
                    letterSpacing: "0.02em",
                  }}
                >
                  <th style={{ padding: "12px 16px", width: "30%" }}>ID &amp; Kegiatan</th>
                  <th style={{ padding: "12px 14px", width: "20%" }}>Ruangan</th>
                  <th style={{ padding: "12px 14px", width: "24%" }}>Jadwal Pelaksanaan</th>
                  <th style={{ padding: "12px 14px", width: "18%" }}>Peminjam / PIC</th>
                  <th style={{ padding: "12px 16px", width: "8%", textAlign: "right" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((item) => {
                  const { title, subtitle } = getActivityDisplay(
                    item.nama_kegiatan,
                    item.jenis_kegiatan
                  );
                  const rooms = parseRoomList(getBookingRoom(item));
                  const jamSlots = parseJamSlots(item.jam);
                  const itemDate = normalizeBookingDate(item.tanggal_mulai);
                  const isToday = itemDate === todayDate;
                  const isTomorrow = itemDate === tomorrowDate;
                  const picName = formatTitleCase(item.pic || item.nama_pengisi) || "-";
                  const email = (item.email_konfirmasi || item.email_pengisi || "").trim();

                  return (
                    <tr
                      key={item.form_id}
                      onClick={() => setSelectedBooking(item)}
                      className={`booking-row ${isToday ? "booking-row-today" : ""}`}
                      style={{ borderBottom: "1px solid #f3f4f6" }}
                    >
                      {/* 1. ID & Kegiatan */}
                      <td
                        style={{
                          padding: "14px 16px",
                          verticalAlign: "top",
                          boxShadow: isToday ? "inset 4px 0 0 #22c55e" : undefined,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
                          <span
                            style={{
                              backgroundColor: "#eff6ff",
                              color: "#1d4ed8",
                              padding: "2px 7px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: "700",
                              flexShrink: 0,
                              marginTop: "2px",
                            }}
                          >
                            #{item.form_id}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                fontWeight: "600",
                                color: "#111827",
                                lineHeight: 1.4,
                                wordBreak: "break-word",
                              }}
                            >
                              {title}
                            </div>
                            {subtitle && (
                              <div
                                style={{
                                  fontSize: "11px",
                                  fontWeight: "500",
                                  color: "#6b7280",
                                  marginTop: "3px",
                                }}
                              >
                                {subtitle}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 2. Ruangan */}
                      <td style={{ padding: "14px 14px", verticalAlign: "top" }}>
                        {rooms.length > 0 ? (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                            {rooms.map((room) => (
                              <span
                                key={room}
                                style={{
                                  backgroundColor: "#eff6ff",
                                  color: "#1e40af",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  border: "1px solid #dbeafe",
                                }}
                              >
                                {room}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: "#9ca3af" }}>-</span>
                        )}
                      </td>

                      {/* 3. Jadwal Pelaksanaan */}
                      <td style={{ padding: "14px 14px", verticalAlign: "top", color: "#374151" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontWeight: "600", color: "#111827" }}>
                            {formatIndonesianDate(item.tanggal_mulai)}
                          </span>
                          {renderDateBadge(isToday, isTomorrow)}
                        </div>
                        {jamSlots.length > 0 ? (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "2px",
                              marginTop: "4px",
                              fontSize: "12px",
                              color: "#4b5563",
                            }}
                          >
                            {jamSlots.map((slot, idx) => (
                              <span key={`${slot}-${idx}`}>{slot}</span>
                            ))}
                          </div>
                        ) : (
                          <div style={{ marginTop: "4px", fontSize: "12px", color: "#9ca3af" }}>
                            -
                          </div>
                        )}
                      </td>

                      {/* 4. Peminjam / PIC */}
                      <td style={{ padding: "14px 14px", verticalAlign: "top" }}>
                        <div style={{ fontWeight: "600", color: "#111827" }}>{picName}</div>
                        {email && (
                          <div
                            style={{
                              fontSize: "11px",
                              color: "#6b7280",
                              marginTop: "2px",
                              wordBreak: "break-word",
                            }}
                          >
                            {email}
                          </div>
                        )}
                      </td>

                      {/* 5. Aksi */}
                      <td style={{ padding: "14px 16px", verticalAlign: "top", textAlign: "right" }}>
                        <button
                          type="button"
                          className="booking-detail-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBooking(item);
                          }}
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tampilan Card Responsif untuk Layar Kecil / Mobile */}
          <div className="booking-cards-mobile">
            {filteredBookings.map((item) => {
              const { title, subtitle } = getActivityDisplay(
                item.nama_kegiatan,
                item.jenis_kegiatan
              );
              const rooms = parseRoomList(getBookingRoom(item));
              const jamSlots = parseJamSlots(item.jam);
              const itemDate = normalizeBookingDate(item.tanggal_mulai);
              const isToday = itemDate === todayDate;
              const isTomorrow = itemDate === tomorrowDate;
              const picName = formatTitleCase(item.pic || item.nama_pengisi) || "-";
              const email = (item.email_konfirmasi || item.email_pengisi || "").trim();

              return (
                <div
                  key={item.form_id}
                  onClick={() => setSelectedBooking(item)}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "10px",
                    border: isToday ? "1px solid #86efac" : "1px solid #e5e7eb",
                    borderLeft: isToday ? "4px solid #22c55e" : "1px solid #e5e7eb",
                    backgroundColor: isToday ? "#f0fdf4" : "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "8px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                      <span
                        style={{
                          backgroundColor: "#eff6ff",
                          color: "#1d4ed8",
                          padding: "2px 7px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: "700",
                        }}
                      >
                        #{item.form_id}
                      </span>
                      {renderDateBadge(isToday, isTomorrow)}
                    </div>
                    <button
                      type="button"
                      className="booking-detail-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBooking(item);
                      }}
                    >
                      Detail
                    </button>
                  </div>

                  <div style={{ fontWeight: "700", fontSize: "14px", color: "#111827" }}>{title}</div>
                  {subtitle && (
                    <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>
                      {subtitle}
                    </div>
                  )}

                  <div style={{ marginTop: "10px", fontSize: "12px", color: "#374151" }}>
                    <div style={{ fontWeight: "600" }}>{formatIndonesianDate(item.tanggal_mulai)}</div>
                    {jamSlots.length > 0 && (
                      <div style={{ color: "#4b5563", marginTop: "2px" }}>
                        {jamSlots.join(" • ")}
                      </div>
                    )}
                  </div>

                  {rooms.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "10px" }}>
                      {rooms.map((room) => (
                        <span
                          key={room}
                          style={{
                            backgroundColor: "#eff6ff",
                            color: "#1e40af",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "600",
                            border: "1px solid #dbeafe",
                          }}
                        >
                          {room}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: "10px",
                      paddingTop: "8px",
                      borderTop: "1px solid #e5e7eb",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ fontWeight: "600", color: "#111827" }}>{picName}</span>
                    {email && <span style={{ color: "#6b7280" }}> · {email}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal Detail Booking Lengkap */}
      <BookingDetailModal
        booking={selectedBooking}
        todayDate={todayDate}
        onClose={() => setSelectedBooking(null)}
      />
    </section>
  );
}
