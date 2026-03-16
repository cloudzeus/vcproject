import { NextResponse } from "next/server";
import { auth } from "@/auth";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { address: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.address?.trim()) {
    return NextResponse.json({ error: "Address is required" }, { status: 400 });
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Google Maps API key not configured" }, { status: 500 });
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(body.address)}&key=${apiKey}`;
    const res = await fetch(url);
    const json = await res.json();

    if (json.status === "OK" && json.results?.[0]) {
      const loc = json.results[0].geometry.location;
      return NextResponse.json({ lat: loc.lat, lng: loc.lng });
    }

    return NextResponse.json({ error: `Geocoding failed: ${json.status}` }, { status: 400 });
  } catch (e) {
    console.error("Geocode error:", e);
    return NextResponse.json({ error: "Geocoding failed" }, { status: 500 });
  }
}
