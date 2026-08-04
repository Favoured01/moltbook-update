/**
 * Generates a self-contained SVG mockup (as a data URL) for demo mode, so the
 * storefront is fully browsable/testable before Printify credentials are
 * connected — no external image host required.
 */
export function placeholderMockup(label: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900">
    <rect width="900" height="900" fill="#f4ede4"/>
    <rect x="220" y="180" width="460" height="560" rx="28" fill="#ffffff" stroke="${accent}" stroke-width="6"/>
    <rect x="270" y="260" width="360" height="360" rx="16" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-width="3" stroke-dasharray="10 8"/>
    <text x="450" y="450" text-anchor="middle" font-family="ui-sans-serif,system-ui" font-size="28" fill="${accent}" font-weight="600">Print Area</text>
    <text x="450" y="720" text-anchor="middle" font-family="ui-sans-serif,system-ui" font-size="34" fill="#4a4038" font-weight="700">${escapeXml(
      label
    )}</text>
    <text x="450" y="760" text-anchor="middle" font-family="ui-sans-serif,system-ui" font-size="18" fill="#8a7d6f">Demo mockup — connect Printify for the real product photo</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      default:
        return "&quot;";
    }
  });
}
