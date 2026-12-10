/**
 * A small, safe Markdown renderer for the task Context preview (M9).
 *
 * Supports: # headings, paragraphs, - / * bullet lists, 1. numbered lists, > quotes,
 * --- rules, ``` code fences, and inline **bold**, *italic*, `code` and [links](https://...).
 *
 * It builds React elements and never uses innerHTML, so anything typed in is shown as text.
 * Links are only made for http(s) and mailto addresses. This is deliberately not a full
 * CommonMark parser: no nested lists, tables or images.
 */

const FENCE = /^```/;
const HEADING = /^(#{1,6})\s+(.+?)\s*$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const QUOTE = /^\s*>\s?(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const SAFE_URL = /^(https?:\/\/|mailto:)/i;

// code | **bold** | *italic* | [text](url)   (underscore italics are skipped so snake_case stays intact)
const INLINE_SOURCE = '(`[^`\\n]+`)|(\\*\\*[^*\\n]+\\*\\*)|(\\*[^*\\s][^*\\n]*\\*)|(\\[[^\\]\\n]+\\]\\([^)\\s]+\\))';

function isBlockStart(line) {
  const text = line.trim();
  return (
    FENCE.test(text) ||
    /^#{1,6}\s/.test(text) ||
    RULE.test(line) ||
    QUOTE.test(line) ||
    BULLET.test(line) ||
    NUMBERED.test(line)
  );
}

function renderInline(text, keyBase = 'i') {
  const re = new RegExp(INLINE_SOURCE, 'g');
  const nodes = [];
  let last = 0;
  let count = 0;
  let match;

  while ((match = re.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyBase}-${count++}`;
    const [token, code, bold, italic, link] = match;

    if (code) {
      nodes.push(
        <code key={key} className="rounded bg-due-neutral px-1 py-0.5 font-mono text-xs">
          {token.slice(1, -1)}
        </code>
      );
    } else if (bold) {
      nodes.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (italic) {
      nodes.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    } else if (link) {
      const [, label, url] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      if (SAFE_URL.test(url)) {
        nodes.push(
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-brand-primary decoration-2 underline-offset-2"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(token); // not a safe address: show the raw text, no link
      }
    }
    last = match.index + token.length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function parseBlocks(source) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const key = `b${blocks.length}`;

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (FENCE.test(line.trim())) {
      const code = [];
      i += 1;
      while (i < lines.length && !FENCE.test(lines[i].trim())) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence (or end of text)
      blocks.push(
        <pre
          key={key}
          className="overflow-x-auto rounded-xl bg-surface-page p-3 font-mono text-xs leading-5"
        >
          <code>{code.join('\n')}</code>
        </pre>
      );
      continue;
    }

    const heading = HEADING.exec(line.trim());
    if (heading) {
      const level = heading[1].length;
      const content = renderInline(heading[2], key);
      if (level === 1) {
        blocks.push(<h3 key={key} className="font-heading text-base font-semibold">{content}</h3>);
      } else if (level === 2) {
        blocks.push(<h4 key={key} className="font-heading text-sm font-semibold">{content}</h4>);
      } else {
        blocks.push(<h5 key={key} className="text-sm font-medium">{content}</h5>);
      }
      i += 1;
      continue;
    }

    if (RULE.test(line)) {
      blocks.push(<hr key={key} className="border-text-muted/20" />);
      i += 1;
      continue;
    }

    if (QUOTE.test(line)) {
      const quoted = [];
      while (i < lines.length && QUOTE.test(lines[i])) {
        quoted.push(QUOTE.exec(lines[i])[1]);
        i += 1;
      }
      blocks.push(
        <blockquote key={key} className="border-l-2 border-brand-primary/40 pl-3 text-text-muted">
          {renderInline(quoted.join(' '), key)}
        </blockquote>
      );
      continue;
    }

    const listKind = BULLET.test(line) ? 'ul' : NUMBERED.test(line) ? 'ol' : null;
    if (listKind) {
      const pattern = listKind === 'ul' ? BULLET : NUMBERED;
      const items = [];
      while (i < lines.length && pattern.test(lines[i])) {
        items.push(pattern.exec(lines[i])[1]);
        i += 1;
      }
      const children = items.map((item, n) => <li key={n}>{renderInline(item, `${key}-${n}`)}</li>);
      blocks.push(
        listKind === 'ul' ? (
          <ul key={key} className="list-disc space-y-1 pl-5">{children}</ul>
        ) : (
          <ol key={key} className="list-decimal space-y-1 pl-5">{children}</ol>
        )
      );
      continue;
    }

    // Paragraph: always takes its first line, then continues until a blank line or another block.
    const paragraph = [line.trim()];
    i += 1;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    blocks.push(<p key={key}>{renderInline(paragraph.join(' '), key)}</p>);
  }

  return blocks;
}

export default function Markdown({ source }) {
  return <div className="space-y-2 text-sm leading-5 text-text-primary">{parseBlocks(source)}</div>;
}
