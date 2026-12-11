import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    ?.trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "");
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    ?.trim()
    .replace(/^["']|["']$/g, "");

  if (!rawUrl || !key || rawUrl.includes("your-project-id")) {
    return NextResponse.json(
      { error: "Support backend is not configured." },
      { status: 503 }
    );
  }

  let body: {
    type?: unknown;
    contact?: unknown;
    subject?: unknown;
    message?: unknown;
    pageUrl?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const type = body.type === "message" ? "message" : "bug";
  const contact =
    typeof body.contact === "string" ? body.contact.trim().slice(0, 120) : "";
  const subject =
    typeof body.subject === "string" ? body.subject.trim().slice(0, 160) : "";
  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 3000) : "";
  const pageUrl =
    typeof body.pageUrl === "string" ? body.pageUrl.trim().slice(0, 300) : "";

  if (!subject || !message) {
    return NextResponse.json(
      { error: "Please enter both a subject and a message." },
      { status: 400 }
    );
  }

  const supabase = createClient(rawUrl, key);
  const { error } = await supabase.from("support_messages").insert({
    type,
    contact: contact || null,
    subject,
    message,
    page_url: pageUrl || null,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to submit support message." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
