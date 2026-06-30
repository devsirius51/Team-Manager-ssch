export interface ParsedAssistantReply {
  notes: string | null;
  copyText: string | null;
  /** Full raw text when structured tags are missing */
  raw: string;
}

export function parseAssistantReply(content: string): ParsedAssistantReply {
  const copyMatch = content.match(/\[\[COPY\]\]([\s\S]*?)\[\[\/COPY\]\]/i);
  const notesMatch = content.match(/\[\[NOTES\]\]([\s\S]*?)\[\[\/NOTES\]\]/i);

  if (copyMatch) {
    return {
      notes: notesMatch?.[1]?.trim() || null,
      copyText: sanitizeCopyText(copyMatch[1].trim()),
      raw: content,
    };
  }

  const legacy = extractLegacyDraftAnswer(content);
  if (legacy) {
    return {
      notes: legacy.notes,
      copyText: legacy.copyText,
      raw: content,
    };
  }

  return {
    notes: null,
    copyText: null,
    raw: content,
  };
}

function sanitizeCopyText(text: string): string {
  return text
    .replace(/^\s*["“]|["”]\s*$/g, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/^[-•]\s+/gm, "")
    .trim();
}

function extractLegacyDraftAnswer(content: string): {
  notes: string | null;
  copyText: string;
} | null {
  const draftLabel = /(?:\*\*)?Draft Answer:?(?:\*\*)?/i;
  const match = content.match(draftLabel);
  if (!match || match.index === undefined) return null;

  const before = content.slice(0, match.index).trim();
  let after = content.slice(match.index + match[0].length).trim();

  after = after.replace(/^["“]/, "").trim();
  const closingQuote = after.match(/^([\s\S]*?)["”]\s*(\n\nIn short|$)/);
  if (closingQuote) {
    after = closingQuote[1].trim();
  }

  const inShortIdx = after.search(/\n\nIn short\b/i);
  if (inShortIdx > 0) {
    after = after.slice(0, inShortIdx).trim();
  }

  const copyText = sanitizeCopyText(after);
  if (!copyText) return null;

  const notes = before
    .replace(/^Here is a draft answer[\s\S]*?\.\s*/i, "")
    .trim();

  return {
    notes: notes || null,
    copyText,
  };
}
