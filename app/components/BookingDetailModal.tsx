"use client";

import { useEffect } from "react";
import {
  BookingItem,
  addDaysToDateString,
  formatIndonesianDate,
  formatTitleCase,
  getActivityDisplay,
  getBookingRoom,
  normalizeBookingDate,
  parseJamSlots,
  parseRoomList,
} from "@/lib/bookings";

interface BookingDetailModalProps {
  booking: BookingItem | null;
  todayDate: string;
  onClose: () => void;
}

function formatDateTimeWib(value: string | null | undefined): string {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function BookingDetailModal({
  booking,
  todayDate,
  onClose,
}: BookingDetailModalProps) {
  useEffect(() => {
    if (!booking) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [booking, onClose]);

  if (!booking) return null;

  const { title, subtitle } = getActivityDisplay(
    booking.nama_kegiatan,
    booking.jenis_kegiatan
  );
  const rooms = parseRoomList(getBookingRoom(booking));
  const jamSlots = parseJamSlots(booking.jam);
  const startDate = normalizeBookingDate(booking.tanggal_mulai);
  const endDate = normalizeBookingDate(booking.tanggal_selesai);
  const tomorrowDate = addDaysToDateString(todayDate, 1);
  const isToday = startDate === todayDate;
  const isTomorrow = startDate === tomorrowDate;

  const picName = formatTitleCase(booking.pic || booking.nama_pengisi) || "-";
  const submitterName = formatTitleCase(booking.nama_pengisi);
  const showSubmitter = Boolean(submitterName && submitterName !== picName);

  const primaryEmail = (booking.email_konfirmasi || booking.email_pengisi || "").trim();
  const secondaryEmail = (booking.email_pengisi || "").trim();
  const showSecondaryEmail = Boolean(
    secondaryEmail && secondaryEmail.toLowerCase() !== primaryEmail.toLowerCase()
  );

  const labelStyle: React.CSSProperties = {
    fontSize: "11px",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.03em",
    color: "#6b7280",
    marginBottom: "4px",
  };

  const valueStyle: React.CSSProperties = {
    fontSize: "14px",
    color: "#111827",
    fontWeight: "500",
    wordBreak: "break-word",
  };

  const cardBoxStyle: React.CSSProperties = {
    padding: "14px 16px",
    borderRadius: "8px",
    backgroundColor: "#f9fafb",
    border: "1px solid #e5e7eb",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-detail-title"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        backgroundColor: "rgba(15, 23, 42, 0.48)",
        backdropFilter: "blur(2px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "660px",
          maxHeight: "90vh",
          overflowY: "auto",
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          border: "1px solid #e5e7eb",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08)",
        }}
      >
        {/* Header Modal */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e5e7eb",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "16px",
            position: "sticky",
            top: 0,
            backgroundColor: "#ffffff",
            zIndex: 1,
          }}
        >
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <span
                style={{
                  backgroundColor: "#eff6ff",
                  color: "#1d4ed8",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                }}
              >
                #{booking.form_id}
              </span>
              <span
                style={{
                  backgroundColor: "#ecfdf5",
                  color: "#065f46",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: "600",
                }}
              >
                {booking.status_booking || "Tersimpan"}
              </span>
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
              {isTomorrow && (
                <span
                  style={{
                    backgroundColor: "#fef3c7",
                    color: "#92400e",
                    padding: "2px 8px",
                    borderRadius: "9999px",
                    fontSize: "11px",
                    fontWeight: "600",
                    border: "1px solid #fde68a",
                  }}
                >
                  Besok
                </span>
              )}
            </div>
            <h2
              id="booking-detail-title"
              style={{ margin: 0, fontSize: "19px", fontWeight: "700", color: "#111827", lineHeight: 1.35 }}
            >
              {title}
            </h2>
            {subtitle && (
              <div style={{ fontSize: "13px", color: "#6b7280", marginTop: "4px" }}>
                Kategori: {subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Tutup detail"
            onClick={onClose}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              border: "1px solid #e5e7eb",
              backgroundColor: "#f9fafb",
              color: "#4b5563",
              fontSize: "18px",
              lineHeight: 1,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            ×
          </button>
        </div>

        {/* Body Modal */}
        <div style={{ padding: "20px 24px", display: "grid", gap: "16px" }}>
          {/* Jadwal & Ruangan */}
          <div style={cardBoxStyle}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
              <div>
                <div style={labelStyle}>Tanggal Pelaksanaan</div>
                <div style={valueStyle}>{formatIndonesianDate(booking.tanggal_mulai)}</div>
                {endDate && endDate !== startDate && (
                  <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "3px" }}>
                    s/d {formatIndonesianDate(endDate)}
                  </div>
                )}
              </div>
              <div>
                <div style={labelStyle}>Jam Penggunaan</div>
                {jamSlots.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    {jamSlots.map((slot, idx) => (
                      <div key={`${slot}-${idx}`} style={valueStyle}>
                        {slot}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={valueStyle}>-</div>
                )}
              </div>
            </div>

            <div style={{ marginTop: "14px", paddingTop: "14px", borderTop: "1px solid #e5e7eb" }}>
              <div style={labelStyle}>Ruangan</div>
              {rooms.length > 0 ? (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "4px" }}>
                  {rooms.map((room) => (
                    <span
                      key={room}
                      style={{
                        backgroundColor: "#eff6ff",
                        color: "#1e40af",
                        padding: "4px 10px",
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
                <div style={valueStyle}>-</div>
              )}
              {(booking.jenis_ruangan || booking.kebutuhan_ruangan) && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", marginTop: "12px" }}>
                  {booking.jenis_ruangan && (
                    <div>
                      <div style={labelStyle}>Jenis Ruangan</div>
                      <div style={{ fontSize: "13px", color: "#374151" }}>{booking.jenis_ruangan}</div>
                    </div>
                  )}
                  {booking.kebutuhan_ruangan && (
                    <div>
                      <div style={labelStyle}>Kebutuhan Ruangan</div>
                      <div style={{ fontSize: "13px", color: "#374151" }}>{booking.kebutuhan_ruangan}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Peminjam / PIC & Identitas */}
          <div style={cardBoxStyle}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
              <div>
                <div style={labelStyle}>Peminjam / PIC</div>
                <div style={valueStyle}>{picName}</div>
                {showSubmitter && (
                  <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>
                    Pengisi Form: {submitterName}
                  </div>
                )}
              </div>
              <div>
                <div style={labelStyle}>BINUSIAN ID</div>
                <div style={{ ...valueStyle, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
                  {booking.binusian_id || "-"}
                </div>
              </div>
              <div>
                <div style={labelStyle}>Status / Role</div>
                <div style={valueStyle}>{booking.status_binusian || "-"}</div>
              </div>
              <div>
                <div style={labelStyle}>Nomor Telepon</div>
                <div style={valueStyle}>{booking.telepon || "-"}</div>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <div style={labelStyle}>Email Konfirmasi</div>
                <div style={valueStyle}>{primaryEmail || "-"}</div>
                {showSecondaryEmail && (
                  <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>
                    Email Pengisi: {secondaryEmail}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Peserta & Peralatan */}
          <div style={cardBoxStyle}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
              <div>
                <div style={labelStyle}>Jumlah Peserta</div>
                <div style={valueStyle}>
                  {booking.jumlah_peserta !== null && booking.jumlah_peserta !== undefined
                    ? `${booking.jumlah_peserta} orang`
                    : "-"}
                </div>
              </div>
              <div>
                <div style={labelStyle}>Peralatan</div>
                <div style={valueStyle}>{booking.peralatan || "-"}</div>
              </div>
            </div>
          </div>

          {/* Metadata Sistem */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "8px",
              fontSize: "11px",
              color: "#9ca3af",
              paddingTop: "4px",
            }}
          >
            <span>Waktu Form: {formatDateTimeWib(booking.waktu_mulai)}</span>
            <span>Diperbarui: {formatDateTimeWib(booking.updated_at)}</span>
          </div>
        </div>

        {/* Footer Modal */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #e5e7eb",
            display: "flex",
            justifyContent: "flex-end",
            backgroundColor: "#fafbfc",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 18px",
              borderRadius: "8px",
              border: "1px solid #d1d5db",
              backgroundColor: "#ffffff",
              color: "#374151",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
