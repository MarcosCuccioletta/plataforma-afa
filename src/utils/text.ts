const ENTITY_MAP: Record<string, string> = {
  '&apos;': "'", '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'",
}

// Some player names come back from the API with literal HTML entities (e.g. names with an apostrophe).
export function decodeEntities(text: string): string {
  return text.replace(/&(apos|amp|lt|gt|quot|#39);/g, m => ENTITY_MAP[m] ?? m)
}
