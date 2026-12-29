/**
 * Build a normalized Redis/cache key. Every segment is lowercased and trimmed
 * so callers cannot accidentally split one logical entry across variants.
 */
export function buildCacheKey(prefix: string, ...parts: string[]): string {
  return `${prefix}:${parts.map((part) => part.toLowerCase().trim()).join(":")}`;
}
