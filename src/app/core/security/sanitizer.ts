/**
 * Client-side input hardening — the web twin of `security_sanitizer.dart`.
 *
 * Honest scope: this only raises the bar for casual injection (XSS shells,
 * `javascript:` links, event-handler payloads, control-char smuggling). Real
 * protection is server-side (escaping, validation, CSP headers, httpOnly
 * sessions). Nothing here is a secret-keeper: any client code can be read.
 */

/** Strips script tags and inline event-handler attributes (`on*=`). */
export function sanitizeText(input: string): string {
  if (!input) return input;
  return input
    .replace(/<\s*\/?\s*(script|iframe|object|embed|form|base|link|meta)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ' ')
    .replace(/\s+href\s*=\s*["']?\s*javascript:[^"'\s>]*/gi, ' ');
}

/** Strips bidi/control chars, collapses whitespace runs. Never trims mid-word. */
export function sanitizeOneLine(input: string): string {
  return sanitizeText(input)
    .replace(/[‎‏؜؝‌‍⁠﻿­‪-‮⁦-⁩]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Suspicious payload — a validator fails on this with a localized message. */
export function isSuspicious(input: string): boolean {
  if (!input) return false;
  return [
    /<\s*script\b/i,
    /<\s*iframe\b/i,
    /\bon[a-z]+\s*=/i,
    /javascript\s*:/i,
    /\bhref\s*=\s*["']?\s*javascript:/i,
    /<\s*(style|link|meta|base|object|embed)\b/i,
    /select\s+\*\s+from/i,
    /drop\s+table/i,
    /union\s+select/i,
    /<[^>]*src\s*=\s*["']?data:text\/html/i,
  ].some((p) => p.test(input));
}

/** URL schemes a link may use. Everything else (`javascript:`, `data:`, …) dies. */
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/** A URL safe to bind to an anchor. Relative URLs and `#` fragments pass. */
export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed === '' || trimmed.startsWith('#')) return true;
  if (/^\s*(javascript|data|vbscript|file):/i.test(trimmed)) return false;
  if (/[\r\n<>""'`]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed, 'https://qurb.local');
    return SAFE_PROTOCOLS.has(parsed.protocol) || parsed.origin === 'https://qurb.local';
  } catch {
    return false;
  }
}

/** Returns the URL when safe, otherwise `null` (the tile renders as idle). */
export function safeUrl(url: string | null): string | null {
  return url !== null && isSafeUrl(url) ? url : null;
}

/** Email header-injection guard — no newlines, quotes or angle brackets. */
export function isSafeEmail(email: string): boolean {
  if (!email) return false;
  if (/[\r\n<>""'`]/.test(email)) return false;
  return /^[^\s@<>""'`]+@[^\s@<>""'`]+\.[^\s@<>""'`]+$/.test(email.trim());
}

/**
 * File guard for future `<input type=file>` (avatar / receipt uploads).
 * Extension AND MIME must both match; size is in bytes. Returns the first
 * rejection reason, or `null` when the file may go up. The server must
 * re-validate — the client check is UX, not security.
 */
export function fileRejection(
  name: string,
  size: number,
  mimeType: string,
  allowed: readonly { ext: string; mime: string }[],
  maxBytes = 5 * 1024 * 1024,
): string | null {
  if (size <= 0) return 'empty';
  if (size > maxBytes) return 'too_large';
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  const match = allowed.find((a) => a.ext === ext && a.mime === mimeType);
  if (!match) return 'bad_type';
  return null;
}
