/**
 * Prompter Text Formatter for Widescreen Teleprompter
 *
 * Formats punctuation for single-line ticker animation:
 * - Inserts a 4-space non-breaking tab space (\u00A0\u00A0\u00A0\u00A0) after commas and full stops
 * - Handles ellipses (...) as single punctuation units
 * - Preserves numbers with commas (e.g., 10,000) and decimal numbers (e.g., 3.14)
 * - Preserves technical library/domain/file extensions (e.g., Node.js, socket.io, resume.pdf)
 * - Preserves closing quotation marks / parentheses adjacent to punctuation
 * - Converts newlines into visually distinct tab-spaced diamond breaks
 */

export const PROMPTER_TAB_SPACE = '\u00A0\u00A0\u00A0\u00A0';

export function formatPrompterPunctuation(rawText: string): string {
  if (!rawText) return '';
  const TAB = PROMPTER_TAB_SPACE;

  return (
    rawText
      .trim()
      // 1. Flatten newlines into a tab-spaced diamond break
      .replace(/\r?\n+/g, `${TAB}✦${TAB}`)
      // 2. Multi-dot ellipsis (e.g. '...', '....') followed by optional whitespace -> '...' + TAB
      .replace(/\.{2,}\s*/g, `...${TAB}`)
      // 3. Full stops (periods not within numbers or tech extensions, preserving any adjacent closing quote/paren)
      .replace(/(?<!\d)\.(?!\d|[a-zA-Z]{1,4}(?!\w))(["'”’)]*)(?:\s+|$)/g, `.$1${TAB}`)
      // 4. Commas (not followed immediately by digits like 10,000; preserves closing quote/paren)
      .replace(/,(?!\d)(["'”’)]*)\s*/g, `,$1${TAB}`)
      // 5. Question and exclamation marks (sentence terminators; preserves closing quote/paren)
      .replace(/([!?]+["'”’)]*)(?:\s+|$)/g, `$1${TAB}`)
      // 6. Semicolons followed by whitespace
      .replace(/;(?:\s+|$)/g, `;${TAB}`)
  );
}
