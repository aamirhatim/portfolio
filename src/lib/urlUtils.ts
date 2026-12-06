/**
 * Opens an external URL in a new tab only if its protocol is http: or https:,
 * enforcing noopener and noreferrer to prevent reverse tabnabbing and javascript: execution.
 */
export function openSafeExternalUrl(rawUrl: string): void {
    try {
        const parsed = new URL(rawUrl, window.location.origin);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
            console.warn("Blocked navigation to unsafe URL protocol:", parsed.protocol);
            return;
        }
        window.open(parsed.href, "_blank", "noopener,noreferrer");
    } catch {
        console.warn("Blocked navigation to malformed URL:", rawUrl);
    }
}
