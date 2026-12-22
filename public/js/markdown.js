/**
 * Clean, safe, zero-dependency Markdown renderer with Ray.so-style gradient code frames
 * and language-aware syntax highlighting.
 */

import {
  CODE_THEMES,
  displayLangLabel,
  formatCodeForDisplay,
  highlightCode,
  normalizeLang,
} from './highlight.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const VALID_THEMES = new Set(CODE_THEMES.map((t) => t.id));

function parseFenceMeta(infoString) {
  const info = String(infoString || '').trim();
  const langMatch = info.match(/^([a-zA-Z0-9_+#-]+)/);
  const lang = langMatch ? langMatch[1] : '';
  const titleMatch = info.match(/title="([^"]+)"/) || info.match(/title='([^']+)'/);
  const themeMatch = info.match(/theme="([^"]+)"/) || info.match(/theme='([^']+)'/) || info.match(/theme=([a-z]+)/);

  return {
    lang,
    title: titleMatch ? titleMatch[1] : '',
    theme: themeMatch && VALID_THEMES.has(themeMatch[1]) ? themeMatch[1] : '',
  };
}

/**
 * Splits highlighted HTML by newline while safely closing and re-opening
 * any active <span class="..."> tag across lines (for multi-line strings/comments).
 */
function wrapCodeLines(highlightedHtml) {
  const rawLines = highlightedHtml.split('\n');
  let activeSpanOpen = '';
  return rawLines
    .map((line) => {
      const prefix = activeSpanOpen;
      // Track last unclosed token span on this line
      const tokens = line.match(/<span class="[^"]+">|<\/span>/g) || [];
      for (const tok of tokens) {
        if (tok.startsWith('<span')) activeSpanOpen = tok;
        else activeSpanOpen = '';
      }
      const suffix = activeSpanOpen ? '</span>' : '';
      return `<span class="code-line">${prefix}${line || ' '}${suffix}</span>`;
    })
    .join('');
}

function renderCodeFrame(rawCode, fenceInfo, options = {}) {
  const { lang, title, theme: fenceTheme } = parseFenceMeta(fenceInfo);
  const theme = fenceTheme || (VALID_THEMES.has(options.codeTheme) ? options.codeTheme : 'sunset');
  const normLang = normalizeLang(lang);
  const formatted = formatCodeForDisplay(rawCode, normLang);
  const highlighted = highlightCode(formatted, normLang);
  const lineCount = formatted ? formatted.split('\n').length : 1;
  const showLineNumbers = options.lineNumbers !== false && lineCount >= 2;
  const langLabel = displayLangLabel(normLang);
  const encodedRaw = encodeURIComponent(formatted);

  const innerCode = showLineNumbers ? wrapCodeLines(highlighted) : highlighted;

  return `
    <div class="code-frame code-theme-${escapeHtml(theme)}" data-code-lang="${escapeHtml(normLang)}">
      <div class="code-window">
        <div class="code-window-bar">
          <div class="code-dots" aria-hidden="true">
            <span class="dot dot-red"></span>
            <span class="dot dot-yellow"></span>
            <span class="dot dot-green"></span>
          </div>
          <div class="code-window-title">${escapeHtml(title || langLabel)}</div>
          <div class="code-window-actions">
            ${title ? `<span class="code-lang-pill">${escapeHtml(langLabel)}</span>` : ''}
            <button type="button" class="code-copy-btn" data-copy-code="${encodedRaw}" title="Copiar código">Copiar</button>
            <button type="button" class="code-expand-btn" title="Ver código en grande" aria-label="Ver código en grande">⤢</button>
          </div>
        </div>
        <pre class="code-pre ${showLineNumbers ? 'with-line-numbers' : ''}"><code>${innerCode}</code></pre>
      </div>
    </div>
  `.trim();
}

function renderInline(raw) {
  const codeSpans = [];
  let text = escapeHtml(raw);

  // Protect inline code spans first
  text = text.replace(/`([^`\n]+)`/g, (_, code) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Links [label](url) - allow http(s) and relative links
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Highlight ==text==
  text = text.replace(/==([^=\n]+)==/g, '<mark>$1</mark>');

  // Bold **text** or __text__
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');

  // Strikethrough ~~text~~
  text = text.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');

  // Italic *text* or _text_
  text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  text = text.replace(/(^|[^\w])_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>');

  // Restore inline code spans
  text = text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)]);
  return text;
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((c) => c.trim());
}

export function renderMarkdown(markdown, options = {}) {
  const src = String(markdown || '').replace(/\r\n/g, '\n').trim();
  if (!src) return '<p class="muted"><em>Sin contenido todavía...</em></p>';

  const lines = src.split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block (supports ```lang title="..." theme="...")
    const fenceMatch = line.match(/^```(.*)$/);
    if (fenceMatch) {
      const fenceInfo = fenceMatch[1] || '';
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      html.push(renderCodeFrame(codeLines.join('\n'), fenceInfo, options));
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      html.push('<hr />');
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      html.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    // Table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(splitTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows
        .map((r) => `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] || '')}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      html.push(`<table>${thead}${tbody}</table>`);
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      html.push(`<blockquote>${renderMarkdown(quoteLines.join('\n'), options)}</blockquote>`);
      continue;
    }

    // Unordered list (including task items)
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        const content = lines[i].replace(/^\s*[-*+]\s+/, '');
        const taskMatch = content.match(/^\[( |x|X)\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x' ? 'checked' : '';
          items.push(`<li style="list-style:none;margin-left:-1.2em;"><input type="checkbox" disabled ${checked} /> ${renderInline(taskMatch[2])}</li>`);
        } else {
          items.push(`<li>${renderInline(content)}</li>`);
        }
        i++;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const content = lines[i].replace(/^\s*\d+\.\s+/, '');
        items.push(`<li>${renderInline(content)}</li>`);
        i++;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (consume consecutive plain lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^```/.test(lines[i]) &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*([-*_])\1{2,}\s*$/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    html.push(`<p>${renderInline(paraLines.join('\n')).replace(/\n/g, '<br />')}</p>`);
  }

  return html.join('\n');
}
