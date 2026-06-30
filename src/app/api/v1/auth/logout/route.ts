import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return NextResponse.json({ message: "Signed out" });
  } catch (error) {
    console.error("[auth/logout]", error);
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
