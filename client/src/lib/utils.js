import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Validate external URLs to allow only http:// and https:// protocols (prevents javascript: XSS).
 */
export function safeUrl(value, { allowBareDomain = false } = {}) {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const candidate =
    allowBareDomain && !/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN")}`;
}

export function timeAgo(dateInput) {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
}

/**
 * Transparent fee breakdown: 0% worker commission, clear platform fee disclosure.
 */
export function calculateFeeBreakdown(grossAmount) {
  const gross = Math.max(0, Number(grossAmount) || 0);
  const workerFeeRate = 0;
  const workerFee = Math.round(gross * workerFeeRate);
  const netWorkerPayout = gross - workerFee;
  return {
    gross,
    workerFeeRate,
    workerFee,
    netWorkerPayout,
    badgeLabel: "0% Worker Fee",
  };
}

/**
 * Generate and download a standards-compliant .ics calendar invite for screening interviews.
 */
export function downloadIcsInvite({ title = "SkillHire Interview", startDate, durationMinutes = 30, description = "", location = "" }) {
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SkillHire//Interview Scheduler//EN",
    "BEGIN:VEVENT",
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${title.replace(/\r?\n/g, " ")}`,
    `DESCRIPTION:${description.replace(/\r?\n/g, " ")}`,
    `LOCATION:${location.replace(/\r?\n/g, " ")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "skillhire-interview.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
