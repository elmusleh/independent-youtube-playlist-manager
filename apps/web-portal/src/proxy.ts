import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/middleware";

export async function proxy(request: NextRequest) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.next();
  }
  return await createClient(request);
}

export const config = {
  // Only cookie-authenticated Supabase routes need session refresh; public pages and
  // /api/releases or /api/firefox-beta-updates never depend on Supabase cookies.
  matcher: ["/api/tokens"],
};
