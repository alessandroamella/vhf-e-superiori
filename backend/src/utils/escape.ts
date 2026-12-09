const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escape a value for safe interpolation into HTML */
export function escapeHtml(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

/** Escape a string for literal use inside a RegExp */
export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Sanitize text passed to ImageMagick `-annotate`:
 * a leading `@` reads a file, `%` triggers escapes, `\` is an escape char.
 */
export function sanitizeImText(v: unknown, maxLen = 120): string {
  return (
    String(v ?? "")
      // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping control chars on purpose
      .replace(/[\x00-\x1f\x7f\\]/g, "")
      .replace(/^@+/, "")
      .replace(/%/g, "%%")
      .slice(0, maxLen)
  );
}
