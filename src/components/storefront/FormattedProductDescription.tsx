import React from 'react';

interface FormattedProductDescriptionProps {
  description?: string;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;|&mdash;/g, '–')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 31 ? String.fromCharCode(code) : '';
    })
    // Unescape Markdown backslash-escaped characters like \[POWERFUL\], 15\.3, \-, \+
    .replace(/\\([[\].,\-+()*!_:&/#~\\])/g, '$1')
    .replace(/\uFFFD+/g, '');
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

/**
 * Renders inline formatting (**bold**, <strong>bold</strong>, <b>bold</b>, *italic*, <em>italic</em>)
 * safely into React nodes without dangerouslySetInnerHTML.
 */
function renderInlineTokens(rawText: string): React.ReactNode[] {
  const cleaned = decodeHtmlEntities(
    rawText
      .replace(/<\/?(?:strong|b)[^>]*>/gi, '**')
      .replace(/<\/?(?:em|i)[^>]*>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    // Highlight [FEATURE TITLE]: pattern neatly by making it bold
    .replace(/^\[([^\]]+)\]\s*:/, '**$1:**');

  // Split by **bold** tokens
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#1F2937]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

type BlockNode =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

function parseHtmlAndMarkdownToBlocks(rawInput: string): BlockNode[] {
  if (!rawInput || !rawInput.trim()) return [];

  // Normalize HTML block tags into line-oriented markdown equivalents so mixed HTML + Markdown parses seamlessly
  let normalized = rawInput
    .replace(/\r\n/g, '\n')
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n')
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n### $1\n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n* $1\n')
    .replace(/<\/?(?:ul|ol|div|section|article|span)[^>]*>/gi, '\n')
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n$1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    // Separate headings glued directly onto bullets (e.g. "## About this item* \[POWERFUL...")
    .replace(/(#{1,3}\s+[^\n*]+?)\s*\*\s+/g, '$1\n* ')
    // Separate inline bullets glued together (e.g. "...go\.* \[COMPACT...")
    .replace(/([.!?])\s*\*\s+(?=\\?\[|[A-Z])/g, '$1\n* ');

  // Convert HTML <table>...</table> into Markdown pipe tables if present
  normalized = normalized.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, tableInner: string) => {
    const trMatches = tableInner.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
    if (trMatches.length === 0) return '';
    const mdRows: string[] = [];
    trMatches.forEach((tr, rowIdx) => {
      const cellMatches = tr.match(/<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi) || [];
      const cells = cellMatches.map((c) => stripTags(c));
      if (cells.length > 0) {
        mdRows.push(`| ${cells.join(' | ')} |`);
        if (rowIdx === 0) {
          mdRows.push(`| ${cells.map(() => '---').join(' | ')} |`);
        }
      }
    });
    return `\n${mdRows.join('\n')}\n`;
  });

  const lines = normalized.split('\n');
  const blocks: BlockNode[] = [];

  let currentList: { ordered: boolean; items: string[] } | null = null;
  let currentTableLines: string[] = [];
  let currentParagraphLines: string[] = [];

  const flushParagraph = () => {
    if (currentParagraphLines.length > 0) {
      const text = currentParagraphLines.join(' ').trim();
      if (text) {
        blocks.push({ type: 'paragraph', text });
      }
      currentParagraphLines = [];
    }
  };

  const flushList = () => {
    if (currentList && currentList.items.length > 0) {
      blocks.push({
        type: 'list',
        ordered: currentList.ordered,
        items: currentList.items,
      });
    }
    currentList = null;
  };

  const flushTable = () => {
    if (currentTableLines.length > 0) {
      const parsedRows = currentTableLines
        .map((line) =>
          line
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((cell) => cell.trim())
        )
        .filter((cells) => cells.some((c) => c.length > 0));

      // Filter out separator lines like | --- | --- |
      const dataRows = parsedRows.filter(
        (cells) => !cells.every((c) => /^[:\-]+$/.test(c) || c === '')
      );

      if (dataRows.length > 0) {
        const headers = dataRows[0];
        const rows = dataRows.slice(1);
        blocks.push({ type: 'table', headers, rows });
      }
      currentTableLines = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      flushTable();
      continue;
    }

    // Markdown table row: | Col 1 | Col 2 |
    if (line.startsWith('|') && line.endsWith('|') && line.split('|').length > 2) {
      flushParagraph();
      flushList();
      currentTableLines.push(line);
      continue;
    } else if (currentTableLines.length > 0) {
      flushTable();
    }

    // Headings (#, ##, ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        text: headingMatch[2].trim(),
      });
      continue;
    }

    // Unordered bullet (*, -, •)
    const bulletMatch = line.match(/^(?:[*\-•])\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      if (!currentList || currentList.ordered) {
        flushList();
        currentList = { ordered: false, items: [] };
      }
      currentList.items.push(bulletMatch[1].trim());
      continue;
    }

    // Ordered bullet (1., 2.)
    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      if (!currentList || !currentList.ordered) {
        flushList();
        currentList = { ordered: true, items: [] };
      }
      currentList.items.push(orderedMatch[1].trim());
      continue;
    }

    flushList();
    currentParagraphLines.push(line);
  }

  flushParagraph();
  flushList();
  flushTable();

  return blocks;
}

export function FormattedProductDescription({ description }: FormattedProductDescriptionProps) {
  const blocks = React.useMemo(
    () => parseHtmlAndMarkdownToBlocks(description || ''),
    [description]
  );

  if (blocks.length === 0) {
    return (
      <p className="text-sm text-[#64748B]">
        No additional description provided for this product.
      </p>
    );
  }

  return (
    <div className="space-y-4 text-sm text-[#475569] leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h2
                key={idx}
                className="text-lg font-bold text-[#1F2937] pt-2 border-b border-slate-100 pb-1.5"
              >
                {renderInlineTokens(block.text)}
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h3 key={idx} className="text-base font-bold text-[#1F2937] pt-1.5">
                {renderInlineTokens(block.text)}
              </h3>
            );
          }
          return (
            <h4 key={idx} className="text-sm font-bold text-[#1F2937] pt-1">
              {renderInlineTokens(block.text)}
            </h4>
          );
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={idx}
              className={`space-y-2 pl-1 ${block.ordered ? 'list-decimal list-inside' : ''}`}
            >
              {block.items.map((item, itemIdx) => (
                <li
                  key={itemIdx}
                  className="flex items-start gap-2.5 text-sm text-[#334155] leading-relaxed"
                >
                  {!block.ordered && (
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#9F2089] shrink-0" />
                  )}
                  <span className="flex-1">{renderInlineTokens(item)}</span>
                </li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-xl border border-[#E5E7EB] my-3"
            >
              <table className="w-full text-sm text-left border-collapse">
                {block.headers.length > 0 && (
                  <thead className="bg-[#FDF2F8] text-[#1F2937] border-b border-[#E5E7EB]">
                    <tr>
                      {block.headers.map((header, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider"
                        >
                          {renderInlineTokens(header)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody className="divide-y divide-[#E5E7EB] bg-white">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-4 py-2.5 text-xs sm:text-sm ${
                            cIdx === 0
                              ? 'font-semibold text-[#1F2937] w-2/5'
                              : 'text-[#475569]'
                          }`}
                        >
                          {renderInlineTokens(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={idx} className="text-sm text-[#334155] leading-relaxed">
            {renderInlineTokens(block.text)}
          </p>
        );
      })}
    </div>
  );
}
