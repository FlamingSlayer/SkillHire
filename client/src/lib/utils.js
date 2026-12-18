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
