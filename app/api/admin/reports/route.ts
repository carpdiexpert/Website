import { NextResponse } from "next/server";
import { requireAdmin, adminDb } from "@/lib/firebase-admin";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);

    const db = adminDb();
    const [reportsSnap, bookingsSnap] = await Promise.all([
      db.collection("reports").get(),
      db.collection("bookings").get(),
    ]);

    const bookingsById = new Map<string, Record<string, any>>();
    const bookingsByMobileDate = new Map<string, Record<string, any>>();

    bookingsSnap.forEach((doc) => {
      const data = doc.data();
      bookingsById.set(doc.id, data);

      const mobile = String(data.mobile ?? "").trim();
      const date = String(data.date ?? "").trim();
      if (mobile && date) {
        bookingsByMobileDate.set(`${mobile}_${date}`, data);
      }
    });

    const reports = reportsSnap.docs.map((doc) => {
      const data = doc.data();
      const bookingId = String(data.bookingId ?? data.booking?.id ?? doc.id).trim();
      const mobile = String(data.mobile ?? "").trim();
      const date = String(data.date ?? "").trim();

      const booking =
        bookingsById.get(bookingId) ||
        (mobile && date ? bookingsByMobileDate.get(`${mobile}_${date}`) : undefined) ||
        {};

      return {
        id: doc.id,
        ...data,
        city: data.city || booking.city || booking.location || "",
        location: data.location || booking.location || booking.city || "",
        citySlug: data.citySlug || booking.citySlug || "",
        slot: data.slot || data.timeSlot || booking.slot || "",
        inspectionLabel:
          data.inspectionLabel || booking.inspectionLabel || "Standard PDI",
      };
    });

    return NextResponse.json({ reports });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed.";
    const status = message.startsWith("Unauthorized")
      ? 401
      : message.startsWith("Forbidden")
        ? 403
        : 500;

    if (status === 500) {
      console.error("Admin reports fetch API error:", error);
    }

    return NextResponse.json(
      { error: status === 500 ? "Unable to load reports." : message },
      { status }
    );
  }
}