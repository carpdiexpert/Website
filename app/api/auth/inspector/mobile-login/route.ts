import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

/**
 * Normalize Indian mobile input to E.164.
 * Accepted examples:
 *   9898888999
 *   09898888999
 *   919898888999
 *   +919898888999
 *   +91 98988 88999
 *
 * Explicit international numbers beginning with + are also accepted.
 */
function normalizeMobile(input: string): { e164: string; candidates: string[] } | null {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  let e164: string;

  if (trimmed.startsWith("+")) {
    if (digits.length < 8 || digits.length > 15 || digits.startsWith("0")) {
      return null;
    }
    e164 = `+${digits}`;
  } else if (digits.length === 10) {
    // The inspector app is currently used in India; a 10-digit input is +91.
    e164 = `+91${digits}`;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    e164 = `+91${digits.slice(1)}`;
  } else if (digits.length === 12 && digits.startsWith("91")) {
    e164 = `+${digits}`;
  } else if (digits.length >= 8 && digits.length <= 15) {
    // Allow an international number entered without the leading plus.
    e164 = `+${digits}`;
  } else {
    return null;
  }

  const normalizedDigits = e164.slice(1);
  const candidates = new Set<string>([
    trimmed,
    digits,
    `+${digits}`,
    e164,
    normalizedDigits,
  ]);

  if (e164.startsWith("+91") && normalizedDigits.length === 12) {
    const local = normalizedDigits.slice(2);
    candidates.add(local);
    candidates.add(`0${local}`);
    candidates.add(`91${local}`);
    candidates.add(`+91${local}`);
  }

  return { e164, candidates: [...candidates].filter(Boolean) };
}

function invalidCredentials() {
  // Keep the response generic so this endpoint does not reveal whether a
  // mobile number belongs to an inspector or a Firebase account.
  return NextResponse.json(
    { ok: false, error: "Invalid mobile number or password" },
    { status: 401, headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const mobileInput = typeof body?.mobile === "string" ? body.mobile : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!mobileInput.trim() || !password || password.length > 256) {
      return invalidCredentials();
    }

    const normalized = normalizeMobile(mobileInput);
    if (!normalized) return invalidCredentials();

    const auth = adminAuth();
    const db = adminDb();

    // First resolve the Firebase Authentication account by its canonical
    // phone number. This handles +91, 91, leading-zero and 10-digit input
    // without relying on the exact formatting stored in Firestore.
    let authUser: Awaited<ReturnType<typeof auth.getUser>> | null = null;
    try {
      authUser = await auth.getUserByPhoneNumber(normalized.e164);
    } catch {
      // Older accounts may not have phoneNumber set in Firebase Auth.
      // Fall back to the inspector profile's mobile field below.
    }

    let inspectorDoc;

    if (authUser) {
      inspectorDoc = await db.collection("inspectors").doc(authUser.uid).get();
    } else {
      // Compatibility fallback for existing inspector records whose mobile
      // field was saved as 10 digits, 0-prefixed, 91-prefixed or E.164.
      const snapshot = await db
        .collection("inspectors")
        .where("mobile", "in", normalized.candidates)
        .limit(2)
        .get();

      if (snapshot.size !== 1) return invalidCredentials();
      inspectorDoc = snapshot.docs[0];
      authUser = await auth.getUser(inspectorDoc.id).catch(() => null);
    }

    if (!inspectorDoc?.exists || !authUser) return invalidCredentials();

    const inspector = inspectorDoc.data();
    if (
      inspector?.uid !== inspectorDoc.id ||
      inspectorDoc.id !== authUser.uid ||
      inspector?.role !== "inspector" ||
      String(inspector?.status).toLowerCase() !== "active" ||
      authUser.disabled
    ) {
      return invalidCredentials();
    }

    // Use the email on the actual Firebase Auth user, not a potentially stale
    // email copied into the Firestore inspector profile. This is the same
    // Firebase account used by the website's email/password login.
    const email = typeof authUser.email === "string" ? authUser.email.trim() : "";
    if (!email) return invalidCredentials();

    const apiKey =
      process.env.FIREBASE_WEB_API_KEY ||
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

    if (!apiKey) {
      console.error("Firebase Web API key missing for inspector mobile login");
      return NextResponse.json(
        { ok: false, error: "Authentication service unavailable" },
        { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } },
      );
    }

    // Verify the exact same email/password credentials used by the website.
    const authResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
        cache: "no-store",
      },
    );

    if (!authResponse.ok) {
      const errorBody = await authResponse.json().catch(() => null);
      console.warn("Inspector mobile password verification failed:", errorBody?.error?.message ?? "Firebase sign-in rejected");
      return invalidCredentials();
    }

    const authData = await authResponse.json();
    if (authData.localId !== authUser.uid || authData.localId !== inspectorDoc.id) {
      return invalidCredentials();
    }

    const customToken = await auth.createCustomToken(authUser.uid);

    return NextResponse.json(
      { ok: true, customToken },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (error) {
    console.error("Inspector mobile login error:", error);
    return NextResponse.json(
      { ok: false, error: "Login service unavailable" },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  }
}
