import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey || url.includes("your-project-id")) {
    return NextResponse.json({ updatedViaAdmin: false });
  }

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";

  if (!token) {
    return NextResponse.json(
      { error: "Missing authorization token." },
      { status: 401 }
    );
  }

  let body: { username?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const newUsername =
    typeof body.username === "string" ? body.username.trim().toLowerCase() : "";

  if (!newUsername || !/^[a-z0-9_]{3,20}$/.test(newUsername)) {
    return NextResponse.json(
      {
        error:
          "Username must be 3–20 characters (letters, numbers, underscores).",
      },
      { status: 400 }
    );
  }

  const supabaseAdmin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const {
    data: { user },
    error: userError,
  } = await supabaseAdmin.auth.getUser(token);

  if (userError || !user) {
    return NextResponse.json(
      { error: "Invalid or expired session." },
      { status: 401 }
    );
  }

  const { data: existing, error: lookupError } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("username", newUsername)
    .neq("id", user.id)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: lookupError.message }, { status: 500 });
  }

  if (existing) {
    return NextResponse.json(
      { error: `Username @${newUsername} is already taken by another archivist.` },
      { status: 409 }
    );
  }

  const newEmail = `${newUsername}@aniviews.app`;
  const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
    user.id,
    {
      email: newEmail,
      email_confirm: true,
      user_metadata: {
        ...(user.user_metadata || {}),
        username: newUsername,
      },
    }
  );

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 400 });
  }

  return NextResponse.json({ updatedViaAdmin: true, email: newEmail });
}
