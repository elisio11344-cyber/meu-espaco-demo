import { NextResponse, type NextRequest } from "next/server";
import { isAuthEnabled } from "@/lib/supabase/config";
import { updateSession } from "@/lib/supabase/middleware";

export function middleware(request: NextRequest) {
  if (!isAuthEnabled()) return NextResponse.next();
  return updateSession(request);
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
