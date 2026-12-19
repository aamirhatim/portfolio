/**
 * Returns a normalized external http/https URL if valid, or undefined for unsafe/malformed values.
 * Rejects protocol-relative (`//evil.com`) and relative paths so callers never turn local strings
 * into `target="_blank"` external links.
 */
export function getSafeExternalUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("//")) return undefined;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Validates a markdown link href: allows safe external http/https URLs, same-origin
 * single-slash relative paths, hash anchors, and mailto/tel links.
 */
export function getSafeLinkHref(
  rawUrl?: string
): { href: string; external: boolean } | undefined {
  if (!rawUrl) return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("//")) return undefined;

  if (trimmed.startsWith("#") || (trimmed.startsWith("/") && !trimmed.startsWith("//"))) {
    return { href: trimmed, external: false };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { href: parsed.href, external: true };
    }
    if (parsed.protocol === "mailto:" || parsed.protocol === "tel:") {
      return { href: parsed.href, external: false };
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Returns true if a storage image filename is a safe single-segment path without traversal.
 */
export function isSafeStorageFilename(name: string): boolean {
  const trimmed = name.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= 180 &&
    !trimmed.includes("..") &&
    /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(trimmed)
  );
}
