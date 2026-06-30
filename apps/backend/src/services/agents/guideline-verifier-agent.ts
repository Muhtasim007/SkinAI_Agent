/**
 * Checks draft guidelines and recommendation product lists.
 */
export async function runGuidelineVerification(
  draft: string,
  selectedProducts?: Array<Record<string, any>>
): Promise<{ success: boolean; warnings: string[] }> {
  const warnings: string[] = [];
  const text = draft.toLowerCase();
  
  if (selectedProducts && selectedProducts.length > 0) {
    // Soft check: if draft suggests something, make sure it matches database candidates
    if (text.includes("recommend") || text.includes("suggest") || text.includes("try")) {
      const matched = selectedProducts.filter(
        (p) => text.includes(p.name.toLowerCase()) || text.includes(p.slug.toLowerCase())
      );
      if (matched.length === 0) {
        warnings.push("No candidate database product matches were found in recommendations draft.");
        return { success: false, warnings };
      }
    }
  }

  return { success: true, warnings };
}
