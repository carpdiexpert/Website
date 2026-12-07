import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return NextResponse.json(
      {
        success: false,
        error: "Unauthorized: missing Firebase ID token",
      },
      { status: 401 }
    );
  }

  try {
    // 1. Verify Firebase authentication
    const decoded = await adminAuth().verifyIdToken(match[1]);

    if (!decoded.uid) {
      return NextResponse.json(
        { success: false, error: "Invalid Firebase user" },
        { status: 401 }
      );
    }

    const db = adminDb();

    // 2. Verify active inspector
    const inspectorRef = db.collection("inspectors").doc(decoded.uid);
    const inspectorSnapshot = await inspectorRef.get();

    if (!inspectorSnapshot.exists) {
      return NextResponse.json(
        {
          success: false,
          error: "Inspector profile not found",
        },
        { status: 403 }
      );
    }

    const inspector = inspectorSnapshot.data();

    if (
      !inspector ||
      inspector.uid !== decoded.uid ||
      inspector.role !== "inspector" ||
      inspector.status !== "active"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden: active inspector access required",
        },
        { status: 403 }
      );
    }

    // 3. Read submitted inspection data
    let data: Record<string, any>;

    try {
      data = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON request body",
        },
        { status: 400 }
      );
    }

    const {
      bookingId,
      vin,
      odometer,
      vehicleTypes,
      checklistResults,
      checklistComments,
      tyreData,
      healthScore,
      inspectorComments,
      year,
      month,
    } = data;

    // 4. Validate required fields
    if (
      typeof bookingId !== "string" ||
      !bookingId.trim() ||
      typeof vin !== "string" ||
      !vin.trim() ||
      !checklistResults ||
      typeof checklistResults !== "object" ||
      Array.isArray(checklistResults)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid or incomplete inspection data",
        },
        { status: 400 }
      );
    }

    // Inspector comments are submitted by the frontend as string[].
    // Normalize them here so Firestore stores the same shape expected
    // by the PDF builder.
    const cleanInspectorComments: string[] = Array.isArray(inspectorComments)
      ? inspectorComments
          .filter((comment: unknown): comment is string =>
            typeof comment === "string"
          )
          .map((comment: string) => comment.trim())
          .filter(Boolean)
      : typeof inspectorComments === "string"
        ? inspectorComments
            .split(/\r?\n/)
            .map((comment: string) => comment.trim())
            .filter(Boolean)
        : [];

    const cleanBookingId = bookingId.trim();
    const cleanVin = vin.trim().toUpperCase();

    // 5. Prepare Firestore references
    const bookingRef = db.collection("bookings").doc(cleanBookingId);
    const reportRef = db.collection("reports").doc();

    // 6. Save report and update booking atomically
    await db.runTransaction(async (transaction) => {
      const bookingSnapshot = await transaction.get(bookingRef);

      if (!bookingSnapshot.exists) {
        throw new Error("BOOKING_NOT_FOUND");
      }

      const booking = bookingSnapshot.data();

      if (!booking) {
        throw new Error("BOOKING_DATA_MISSING");
      }

      // The booking's inspectorId must match the authenticated UID.
      const bookingInspectorId =
        typeof booking.inspectorId === "string"
          ? booking.inspectorId.trim()
          : "";

      const authenticatedUid = decoded.uid.trim();

      console.log("INSPECTION ASSIGNMENT DEBUG:", {
        bookingId: cleanBookingId,
        authenticatedUid,
        bookingInspectorId,
        bookingFields: Object.keys(booking),
        bookingStatus: booking.status ?? null,
      });

      if (
        !bookingInspectorId ||
        bookingInspectorId !== authenticatedUid
      ) {
        throw new Error("BOOKING_ACCESS_DENIED");
      }

      if (booking.status === "completed") {
        throw new Error("BOOKING_ALREADY_COMPLETED");
      }

      // 7. Create report using trusted booking details
      const reportData = {
        bookingId: cleanBookingId,

        inspectorId: decoded.uid,
        inspector:
          typeof inspector.name === "string"
            ? inspector.name
            : "",

        name:
          typeof booking.name === "string"
            ? booking.name
            : "",

        mobile:
          typeof booking.mobile === "string"
            ? booking.mobile
            : "",

        date:
          typeof booking.date === "string"
            ? booking.date
            : "",

        vin: cleanVin,
        odometer: odometer ?? null,

        brand:
          typeof booking.carBrand === "string"
            ? booking.carBrand
            : "",

        model:
          typeof booking.carModel === "string"
            ? booking.carModel
            : "",

        year: year ?? null,
        month: month ?? null,

        vehicleTypes: Array.isArray(vehicleTypes)
          ? vehicleTypes
          : [],

        checklistResults,

        checklistComments:
          checklistComments &&
          typeof checklistComments === "object" &&
          !Array.isArray(checklistComments)
            ? checklistComments
            : {},

        tyreData:
          tyreData &&
          typeof tyreData === "object" &&
          !Array.isArray(tyreData)
            ? tyreData
            : {},

        healthScore: healthScore ?? null,

        // Store as an array because the frontend and PDF builder
        // both use an array of individual inspector comments.
        inspectorComments: cleanInspectorComments,

        createdAt: new Date(),
        status: "completed",
        approved: false,
      };

      transaction.create(reportRef, reportData);

      transaction.update(bookingRef, {
        status: "completed",
        updatedAt: new Date(),
      });
    });

    // 8. Success response
    return NextResponse.json(
      {
        success: true,
        status: "success",
        message: "Inspection submitted successfully",
        bookingId: cleanBookingId,
        reportId: reportRef.id,
        healthScore: healthScore ?? null,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error: unknown) {
    console.error("Inspection submission error:", error);

    const message =
      error instanceof Error ? error.message : "";

    if (message === "BOOKING_NOT_FOUND") {
      return NextResponse.json(
        {
          success: false,
          error: "Booking not found",
        },
        { status: 404 }
      );
    }

    if (message === "BOOKING_DATA_MISSING") {
      return NextResponse.json(
        {
          success: false,
          error: "Booking document has no readable data",
        },
        { status: 500 }
      );
    }

    if (message === "BOOKING_ACCESS_DENIED") {
      return NextResponse.json(
        {
          success: false,
          error: "Inspector is not assigned to this booking",
        },
        { status: 403 }
      );
    }

    if (message === "BOOKING_ALREADY_COMPLETED") {
      return NextResponse.json(
        {
          success: false,
          error: "Booking already completed",
        },
        { status: 409 }
      );
    }

    if (
      error instanceof Error &&
      error.name === "FirebaseAuthError"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: invalid or expired Firebase ID token",
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Inspection submission failed",
      },
      { status: 500 }
    );
  }
}
