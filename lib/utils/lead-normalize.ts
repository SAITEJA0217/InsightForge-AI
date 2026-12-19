/**
 * Normalizes a contact name by collapsing whitespace and removing consecutive
 * duplicate tokens (case-insensitive), e.g., "SAITEJA REDDY Reddy" -> "SAITEJA REDDY".
 */
export function normalizeContactName(raw: string): string {
  const tokens = raw.trim().split(/\s+/).filter(Boolean);
  const deduped: string[] = [];

  for (const token of tokens) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.toLowerCase() === token.toLowerCase()) {
      continue;
    }
    deduped.push(token);
  }

  return deduped.join(' ');
}

export function hasScrapedWebsiteEvidence(scrapedData?: {
  metaTitle?: string;
  metaDescription?: string;
  headings?: { h1?: string[]; h2?: string[]; h3?: string[] };
  ctaAnalysis?: string[];
  seoObservations?: string[];
}): boolean {
  if (!scrapedData) return false;
  return Boolean(
    scrapedData.metaTitle?.trim() ||
      scrapedData.metaDescription?.trim() ||
      (scrapedData.headings?.h1 && scrapedData.headings.h1.length > 0) ||
      (scrapedData.ctaAnalysis && scrapedData.ctaAnalysis.length > 0)
  );
}
