
import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const mobile =
      typeof body.mobile === "string"
        ? body.mobile.trim()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!mobile || !password || password.length > 256) {
      return NextResponse.json(
        { ok: false, error: "Invalid mobile number or password" },
        { status: 400 }
      );
    }

    // Find inspector by mobile number.
    const snapshot = await adminDb()
      .collection("inspectors")
      .where("mobile", "==", mobile)
      .limit(2)
      .get();

    if (snapshot.size !== 1) {
      return NextResponse.json(
        { ok: false, error: "Invalid mobile number or password" },
        { status: 401 }
      );
    }

    const doc = snapshot.docs[0];
    const inspector = doc.data();

    // Verify inspector record.
    if (
      inspector.uid !== doc.id ||
      inspector.role !== "inspector" ||
      String(inspector.status).toLowerCase() !== "active"
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid mobile number or password" },
        { status: 401 }
      );
    }

    const email =
      typeof inspector.email === "string"
        ? inspector.email.trim()
        : "";

    if (!email) {
      return NextResponse.json(
        { ok: false, error: "Invalid mobile number or password" },
        { status: 401 }
      );
    }

    // Firebase Web API key.
    const apiKey =
      process.env.FIREBASE_WEB_API_KEY ||
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

    if (!apiKey) {
      console.error("Firebase Web API key missing");

      return NextResponse.json(
        { ok: false, error: "Authentication service unavailable" },
        { status: 500 }
      );
    }

    // Authenticate using Firebase Authentication.
    const authResponse = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          returnSecureToken: true,
        }),
        cache: "no-store",
      }
    );

    if (!authResponse.ok) {
      return NextResponse.json(
        { ok: false, error: "Invalid mobile number or password" },
        { status: 401 }
      );
    }

    const authData = await authResponse.json();

    const uid = authData.localId;

    if (
      !uid ||
      uid !== doc.id ||
      uid !== inspector.uid
    ) {
      return NextResponse.json(
        { ok: false, error: "Invalid mobile number or password" },
        { status: 401 }
      );
    }

    // Generate Firebase custom authentication token.
    const customToken =
      await adminAuth().createCustomToken(uid);

    return NextResponse.json(
      {
        ok: true,
        customToken,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );

  } catch (error) {
    console.error("Inspector mobile login error:", error);

    return NextResponse.json(
      {
        ok: false,
        error: "Login service unavailable",
      },
      { status: 500 }
    );
  }
}
