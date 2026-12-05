const LEADING_ARTICLE_RE = /^(?:the|a|an)\s+/;

/**
 * Normalise a guess, display string, or alias into a canonical comparison form.
 * Preserves +, #, and . when part of an identifier (e.g. C++, C#, .NET, 8.3).
 */
export function normalise(raw: string): string {
  let s = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  s = s.replace(/²/g, "2").replace(/[µμ]/g, "u");
  s = s.replace(/[-_/]+/g, " ");

  // Strip punctuation except +, #, . and whitespace/alphanumerics.
  s = s.replace(/[^a-z0-9\s+#.]/g, "");

  // Keep '.' only when immediately followed by an alphanumeric character (.net, 8.3).
  s = s.replace(/\.(?![a-z0-9])/g, "");

  // Keep '+' and '#' only when attached to an alphanumeric or another +/#.
  s = s.replace(/(?<![a-z0-9+#])[+#]+(?![a-z0-9+#])/g, "");

  s = s.trim().replace(/\s+/g, " ");
  s = s.replace(LEADING_ARTICLE_RE, "").trim();

  return s;
}
