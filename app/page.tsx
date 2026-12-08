import { getSupabaseClient } from "@/lib/supabase";
import BookingDashboard from "@/app/components/BookingDashboard";
import {
  BookingItem,
  SyncLogItem,
  getTodayJakarta,
  prepareUpcomingBookings,
} from "@/lib/bookings";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = getSupabaseClient();
  const todayJakarta = getTodayJakarta();
  let bookings: BookingItem[] = [];
  let latestSync: SyncLogItem | null = null;
  let connectionError: string | null = null;

  if (supabase) {
    try {
      const [bookingsRes, syncLogsRes] = await Promise.all([
        supabase
          .from("room_bookings")
          .select("*")
          .not("tanggal_mulai", "is", null)
          .gte("tanggal_mulai", todayJakarta)
          .order("tanggal_mulai", { ascending: true })
          .order("jam", { ascending: true, nullsFirst: false })
          .order("form_id", { ascending: true })
          .limit(500),
        supabase
          .from("sync_logs")
          .select("*")
          .order("synced_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (bookingsRes.error) {
        connectionError = bookingsRes.error.message;
      } else {
        const rawBookings = (bookingsRes.data as BookingItem[]) || [];
        bookings = prepareUpcomingBookings(rawBookings, todayJakarta);
      }

      if (!syncLogsRes.error && syncLogsRes.data) {
        latestSync = syncLogsRes.data as SyncLogItem;
      }
    } catch (err: unknown) {
      connectionError = err instanceof Error ? err.message : "Gagal menghubungi Supabase";
    }
  } else {
    connectionError =
      "Variabel SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di Environment Variables.";
  }

  return (
    <BookingDashboard
      initialBookings={bookings}
      latestSync={latestSync}
      connectionError={connectionError}
      todayDate={todayJakarta}
    />
  );
}
