import sharp from "sharp";

const WIDTH = 1080;
const HEIGHT = 1920;

/** Wrap quote into multiple lines (roughly even length). */
function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (current.length + word.length + 1 <= maxCharsPerLine) {
      current += (current ? " " : "") + word;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Escape for use inside SVG text content. */
function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Build an SVG overlay: dark gradient + quote text (bold sans-serif, large).
 * Composite this over the background image for final card.
 */
function buildOverlaySvg(quoteText: string, author: string): Buffer {
  const lines = wrapText(quoteText, 22);
  const lineHeight = 72;
  const quoteBlockHeight = lines.length * lineHeight;
  const authorHeight = 48;
  const totalTextHeight = quoteBlockHeight + 24 + authorHeight;
  const startY = (HEIGHT - totalTextHeight) / 2 + quoteBlockHeight / 2 + 24;

  const quoteTspans = lines
    .map(
      (line, i) =>
        `<tspan x="540" dy="${i === 0 ? 0 : lineHeight}" text-anchor="middle">${escapeXml(line)}</tspan>`
    )
    .join("\n");

  const svg = `
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="overlay" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:rgba(0,0,0,0.6)"/>
      <stop offset="40%" style="stop-color:rgba(0,0,0,0.4)"/>
      <stop offset="60%" style="stop-color:rgba(0,0,0,0.5)"/>
      <stop offset="100%" style="stop-color:rgba(0,0,0,0.75)"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#overlay)"/>
  <text
    x="540"
    y="${startY}"
    font-family="Arial, Helvetica, sans-serif"
    font-size="56"
    font-weight="bold"
    fill="white"
    text-anchor="middle"
  >
    ${quoteTspans}
  </text>
  <text
    x="540"
    y="${startY + quoteBlockHeight + 24}"
    font-family="Arial, Helvetica, sans-serif"
    font-size="36"
    font-weight="bold"
    fill="rgba(255,255,255,0.95)"
    text-anchor="middle"
  >
    — ${escapeXml(author)}
  </text>
</svg>
`.trim();

  return Buffer.from(svg);
}

/**
 * Resize image to 1080x1920, add gradient overlay and quote text, return PNG buffer.
 */
export async function renderQuoteCard(
  backgroundImageBuffer: Buffer,
  quoteText: string,
  author: string
): Promise<Buffer> {
  const resized = await sharp(backgroundImageBuffer)
    .resize(WIDTH, HEIGHT, { fit: "cover", position: "center" })
    .toBuffer();

  const overlaySvg = buildOverlaySvg(quoteText, author);
  const overlayBuffer = await sharp(overlaySvg).toBuffer();

  const final = await sharp(resized)
    .composite([{ input: overlayBuffer, blend: "over" }])
    .png()
    .toBuffer();

  return final;
}
