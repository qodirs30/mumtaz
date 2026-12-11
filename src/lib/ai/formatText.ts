export type InlineSegment = {
  text: string;
  bold: boolean;
};

export type FormattedLine = {
  heading: boolean;
  segments: InlineSegment[];
};

export function parseInlineBold(raw: string): InlineSegment[] {
  const parts: InlineSegment[] = [];
  const regex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const plain = raw.slice(lastIndex, match.index).replace(/\*\*/g, '');
      if (plain) parts.push({ text: plain, bold: false });
    }
    parts.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    const tail = raw.slice(lastIndex).replace(/\*\*/g, '');
    if (tail) parts.push({ text: tail, bold: false });
  }

  return parts.length > 0 ? parts : [{ text: '', bold: false }];
}

export function formatChatText(text: string): FormattedLine[] {
  return text.split(/\r?\n/).map((line) => {
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      return { heading: true, segments: parseInlineBold(headingMatch[1].trim()) };
    }
    const bulletMatch = line.match(/^(\s*)[-*]\s+(.+)$/);
    if (bulletMatch) {
      return {
        heading: false,
        segments: parseInlineBold(`${bulletMatch[1]}• ${bulletMatch[2]}`),
      };
    }
    return { heading: false, segments: parseInlineBold(line) };
  });
}
