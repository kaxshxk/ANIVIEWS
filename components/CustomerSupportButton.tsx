"use client";

import React, { useState } from "react";
import {
  LifeBuoy,
  Bug,
  MessageSquare,
  X,
  Send,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function CustomerSupportButton({
  className = "",
  label = "Customer Support",
}: {
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"bug" | "message">("bug");
  const [contact, setContact] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const resetForm = () => {
    setType("bug");
    setContact("");
    setSubject("");
    setMessage("");
    setError(null);
    setSubmitted(false);
  };

  const handleClose = () => {
    setOpen(false);
    setTimeout(resetForm, 150);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const pageUrl = typeof window !== "undefined" ? window.location.href : "";
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          contact,
          subject,
          message,
          pageUrl,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSubmitted(true);
        return;
      }

      // Fallback to browser Supabase client if server-side fetch to Supabase failed
      const supabase = createClient();
      if (supabase) {
        const { error: sbError } = await supabase.from("support_messages").insert({
          type,
          contact: contact.trim() || null,
          subject: subject.trim(),
          message: message.trim(),
          page_url: pageUrl || null,
        });
        if (!sbError) {
          setSubmitted(true);
          return;
        }
        setError(sbError.message || data.error || "Could not send message.");
      } else {
        setError(data.error || "Could not send message. Please try again.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 text-[11px] font-mono text-[#9AB0C2] hover:text-[#00E054] transition-colors cursor-pointer ${className}`}
      >
        <LifeBuoy className="w-3.5 h-3.5" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14181C] text-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-[#00E054]" />
                <h2 className="text-sm font-semibold tracking-tight">
                  Customer Support
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1 rounded-lg text-[#9AB0C2] hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close support modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="p-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#00E054] mx-auto" />
                <h3 className="text-base font-semibold">
                  {type === "bug" ? "Bug report received" : "Message sent"}
                </h3>
                <p className="text-xs text-[#9AB0C2]">
                  Thanks for reaching out. Your {type === "bug" ? "bug report" : "message"} has been logged.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-2 px-4 py-2 rounded-lg bg-[#00E054] text-black text-xs font-semibold hover:bg-[#00c94b] transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType("bug")}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                      type === "bug"
                        ? "border-[#00E054] bg-[#00E054]/15 text-[#00E054]"
                        : "border-white/10 bg-white/5 text-[#9AB0C2] hover:text-white"
                    }`}
                  >
                    <Bug className="w-3.5 h-3.5" />
                    Report a Bug
                  </button>
                  <button
                    type="button"
                    onClick={() => setType("message")}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                      type === "message"
                        ? "border-[#00E054] bg-[#00E054]/15 text-[#00E054]"
                        : "border-white/10 bg-white/5 text-[#9AB0C2] hover:text-white"
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Send Message
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#9AB0C2] mb-1">
                    EMAIL OR USERNAME (OPTIONAL)
                  </label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="you@example.com or @username"
                    className="w-full rounded-lg border border-white/10 bg-[#1D232A] px-3 py-2 text-xs text-white placeholder-[#677B8C] focus:outline-none focus:border-[#00E054]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#9AB0C2] mb-1">
                    SUBJECT
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={
                      type === "bug"
                        ? "e.g., Watchlist button not saving"
                        : "e.g., Feature suggestion"
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#1D232A] px-3 py-2 text-xs text-white placeholder-[#677B8C] focus:outline-none focus:border-[#00E054]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono text-[#9AB0C2] mb-1">
                    {type === "bug" ? "WHAT HAPPENED?" : "MESSAGE"}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      type === "bug"
                        ? "Describe the bug and steps to reproduce it..."
                        : "Write your message here..."
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#1D232A] px-3 py-2 text-xs text-white placeholder-[#677B8C] focus:outline-none focus:border-[#00E054] resize-none"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-3 py-2 rounded-lg text-xs text-[#9AB0C2] hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00E054] text-black text-xs font-semibold hover:bg-[#00c94b] disabled:opacity-50 transition-colors"
                  >
                    {submitting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    {submitting ? "Sending..." : "Send"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
