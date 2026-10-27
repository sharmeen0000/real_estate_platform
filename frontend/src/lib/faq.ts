export interface FaqItem { question: string; answer: string }

/** Parses admin text: each "## Question" line starts an item; the lines below it (until the next "## ") are the answer. */
export function parseFaq(content: string | undefined): FaqItem[] {
  if (!content) return [];
  const items: FaqItem[] = [];
  let current: { question: string; lines: string[] } | null = null;
  for (const raw of content.replace(/\r\n/g, '\n').split('\n')) {
    if (raw.startsWith('## ')) {
      if (current) items.push({ question: current.question, answer: current.lines.join('\n').trim() });
      current = { question: raw.slice(3).trim(), lines: [] };
    } else if (current) {
      current.lines.push(raw);
    }
  }
  if (current) items.push({ question: current.question, answer: current.lines.join('\n').trim() });
  return items.filter((i) => i.question && i.answer);
}
