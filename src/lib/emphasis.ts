/**
 * Key words in bold inside light headings (D-110): a dictionary text marks
 * them with **double asterisks**. Returns the text split into plain and
 * emphasised parts; unmatched asterisks stay as they are.
 */
export interface EmphasisPart {
  text: string;
  strong: boolean;
}

export function emphasisParts(text: string): EmphasisPart[] {
  const parts: EmphasisPart[] = [];
  const pattern = /\*\*(.+?)\*\*/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index;
    if (index > last) parts.push({ text: text.slice(last, index), strong: false });
    parts.push({ text: match[1] ?? "", strong: true });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), strong: false });
  return parts;
}

/** The text without the markers, for places that show plain text. */
export function plainText(text: string): string {
  return emphasisParts(text)
    .map((part) => part.text)
    .join("");
}
