import { NextRequest, NextResponse } from "next/server";
import { verifyExtensionToken, getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const MAX_SYNC_PAYLOAD_BYTES = 5 * 1024 * 1024; // 5 MiB ceiling per snapshot

// GET /api/sync: Pull latest snapshot
export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured)
    return NextResponse.json({ error: "Cloud sync is not configured." }, { status: 503 });
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  const { userId, valid } = await verifyExtensionToken(token);
  if (!valid) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid or missing sync token." },
      { status: 401 }
    );
  }

  try {
    const supabase = getSupabaseAdminClient();
    const { data: snapshot, error } = await supabase
      .from("cloud_snapshots")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("[/api/sync] GET failed:", error.message);
      return NextResponse.json({ error: "Failed to load cloud snapshot." }, { status: 500 });
    }

    return NextResponse.json({ status: "success", snapshot });
  } catch (err: unknown) {
    console.error("[/api/sync] GET exception:", err);
    return NextResponse.json({ error: "Sync request failed." }, { status: 500 });
  }
}

// POST /api/sync: Push new snapshot & sync playlists
export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured)
    return NextResponse.json({ error: "Cloud sync is not configured." }, { status: 503 });
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  const { userId, valid } = await verifyExtensionToken(token);
  if (!valid) {
    return NextResponse.json(
      { error: "Unauthorized: Invalid or missing sync token." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const { deviceOrigin = "Browser Extension", payload } = body;

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Invalid payload format." }, { status: 400 });
    }

    const playlists = Array.isArray(payload.playlists) ? payload.playlists : [];
    const metadataCount =
      payload.metadataCache && typeof payload.metadataCache === "object"
        ? Object.keys(payload.metadataCache).length
        : 0;
    const sizeBytes = Buffer.byteLength(JSON.stringify(payload), "utf8");
    if (sizeBytes > MAX_SYNC_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: "Payload exceeds the 5 MB snapshot limit." },
        { status: 413 }
      );
    }

    const supabase = getSupabaseAdminClient();

    // 1. Insert point-in-time cloud snapshot
    const { data: snapshotData, error: snapshotError } = await supabase
      .from("cloud_snapshots")
      .insert({
        user_id: userId,
        device_origin: deviceOrigin,
        playlist_count: playlists.length,
        video_count: metadataCount,
        size_bytes: sizeBytes,
        payload,
      })
      .select("id, created_at")
      .single();

    if (snapshotError) {
      console.error("[/api/sync] POST failed:", snapshotError.message);
      return NextResponse.json({ error: "Failed to save cloud snapshot." }, { status: 500 });
    }

    return NextResponse.json({
      status: "success",
      snapshotId: snapshotData.id,
      timestamp: snapshotData.created_at,
      syncedPlaylists: playlists.length,
      syncedVideos: metadataCount,
      sizeBytes,
    });
  } catch (err: unknown) {
    console.error("[/api/sync] POST exception:", err);
    return NextResponse.json({ error: "Sync request failed." }, { status: 500 });
  }
}
