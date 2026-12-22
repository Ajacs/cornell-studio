/**
 * Zero-dependency, single-pass syntax highlighter and gradient frame theme catalog.
 * Tokenizes raw source code sequentially so keywords inside strings/comments are
 * never mis-highlighted and HTML is always safely escaped.
 */

export const CODE_THEMES = [
  {
    id: 'sunset',
    name: 'Capital Sunset',
    gradient: 'linear-gradient(135deg, #d9463e 0%, #e07a3f 52%, #f2b84b 100%)',
  },
  {
    id: 'ocean',
    name: 'Midnight Ocean',
    gradient: 'linear-gradient(135deg, #0f2942 0%, #1d5fa7 52%, #2ec4b6 100%)',
  },
  {
    id: 'aurora',
    name: 'Aurora Mint',
    gradient: 'linear-gradient(135deg, #134e5e 0%, #2a9d8f 55%, #72efdd 100%)',
  },
  {
    id: 'ultraviolet',
    name: 'Ultraviolet',
    gradient: 'linear-gradient(135deg, #3a0ca3 0%, #7209b7 52%, #f72585 100%)',
  },
  {
    id: 'graphite',
    name: 'Graphite Pro',
    gradient: 'linear-gradient(135deg, #2b3240 0%, #434c5e 52%, #64748b 100%)',
  },
  {
    id: 'minimal',
    name: 'Minimal (Sin marco)',
    gradient: 'none',
  },
];

const LANG_ALIASES = {
  ts: 'typescript',
  tsx: 'typescript',
  typescript: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  javascript: 'javascript',
  mjs: 'javascript',
  py: 'python',
  python: 'python',
  sql: 'sql',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  shell: 'bash',
  html: 'html',
  vue: 'html',
  xml: 'html',
  css: 'css',
  scss: 'css',
  go: 'go',
  golang: 'go',
  java: 'java',
  cs: 'csharp',
  csharp: 'csharp',
  'c#': 'csharp',
  text: 'text',
  txt: 'text',
  plaintext: 'text',
};

export function normalizeLang(lang) {
  const key = String(lang || '').trim().toLowerCase();
  return LANG_ALIASES[key] || (key || 'text');
}

export function displayLangLabel(lang) {
  const norm = normalizeLang(lang);
  const labels = {
    typescript: 'TypeScript',
    javascript: 'JavaScript',
    python: 'Python',
    sql: 'SQL',
    json: 'JSON',
    yaml: 'YAML',
    bash: 'Shell',
    html: 'HTML / Vue',
    css: 'CSS',
    go: 'Go',
    java: 'Java',
    csharp: 'C#',
    text: 'Text',
  };
  return labels[norm] || norm.toUpperCase();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalizes line endings, tabs -> 2 spaces, trims leading/trailing empty lines,
 * and pretty-prints compact valid JSON automatically.
 */
export function formatCodeForDisplay(code, lang) {
  let text = String(code ?? '').replace(/\r\n/g, '\n').replace(/\t/g, '  ');
  // Remove leading/trailing completely blank lines
  const lines = text.split('\n');
  while (lines.length > 0 && !lines[0].trim()) lines.shift();
  while (lines.length > 0 && !lines[lines.length - 1].trim()) lines.pop();
  text = lines.join('\n');

  const norm = normalizeLang(lang);
  if (norm === 'json' && text.trim()) {
    try {
      const parsed = JSON.parse(text);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return text;
    }
  }
  return text;
}

const KEYWORDS = {
  js: new Set([
    'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger',
    'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'finally', 'for',
    'from', 'function', 'if', 'implements', 'import', 'in', 'instanceof', 'interface',
    'let', 'new', 'of', 'private', 'protected', 'public', 'readonly', 'return', 'static',
    'super', 'switch', 'this', 'throw', 'try', 'type', 'typeof', 'var', 'void', 'while',
    'yield', 'as', 'keyof', 'infer', 'satisfies', 'declare', 'namespace', 'abstract',
  ]),
  python: new Set([
    'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
    'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in',
    'is', 'lambda', 'match', 'case', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
    'try', 'while', 'with', 'yield',
  ]),
  sql: new Set([
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'ON',
    'GROUP', 'BY', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'AS', 'AND', 'OR', 'NOT', 'IN',
    'IS', 'NULL', 'DISTINCT', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
    'WITH', 'OVER', 'PARTITION', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
    'CREATE', 'TABLE', 'INDEX', 'VIEW', 'DROP', 'ALTER', 'PRIMARY', 'KEY', 'FOREIGN',
    'ASC', 'DESC', 'EXISTS', 'BETWEEN', 'LIKE', 'ILIKE', 'COUNT', 'SUM', 'AVG', 'MIN',
    'MAX', 'RANK', 'DENSE_RANK', 'ROW_NUMBER', 'COALESCE', 'CAST',
  ]),
  clike: new Set([
    'abstract', 'async', 'await', 'break', 'case', 'catch', 'chan', 'class', 'const',
    'continue', 'default', 'defer', 'do', 'else', 'enum', 'extends', 'fallthrough', 'final',
    'finally', 'for', 'func', 'go', 'if', 'implements', 'import', 'in', 'interface', 'map',
    'namespace', 'new', 'override', 'package', 'private', 'protected', 'public', 'range',
    'readonly', 'record', 'return', 'select', 'static', 'struct', 'super', 'switch', 'this',
    'throw', 'throws', 'try', 'type', 'using', 'var', 'virtual', 'void', 'while',
  ]),
  bash: new Set([
    'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while', 'case', 'esac',
    'function', 'export', 'local', 'return', 'exit', 'echo', 'cd', 'npm', 'node', 'git',
    'aws', 'curl', 'docker', 'kubectl', 'yarn', 'pnpm', 'python', 'python3', 'cat', 'grep',
  ]),
};

const CONSTANTS = new Set(['true', 'false', 'null', 'undefined', 'NaN', 'Infinity', 'True', 'False', 'None', 'nil', 'TRUE', 'FALSE']);

const BUILTIN_TYPES = new Set([
  'Promise', 'Array', 'Map', 'Set', 'Record', 'Partial', 'Required', 'Omit', 'Pick',
  'Readonly', 'Error', 'RangeError', 'TypeError', 'Date', 'RegExp', 'Object', 'String',
  'Number', 'Boolean', 'JSON', 'Math', 'Console', 'Response', 'Request', 'URL', 'Buffer',
  'string', 'number', 'boolean', 'unknown', 'any', 'never', 'object', 'symbol', 'bigint',
  'int', 'float', 'str', 'bool', 'list', 'dict', 'tuple', 'set', 'Optional', 'List', 'Dict',
  'int64', 'float64', 'error', 'byte', 'rune', 'Task', 'List', 'Dictionary', 'Integer',
]);

function span(type, value) {
  const escaped = escapeHtml(value);
  return type ? `<span class="tok-${type}">${escaped}</span>` : escaped;
}

function highlightJson(code) {
  const tokenRe = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],:]/g;
  let out = '';
  let last = 0;
  for (const m of code.matchAll(tokenRe)) {
    if (m.index > last) out += escapeHtml(code.slice(last, m.index));
    const [full, str, colon, boolVal] = m;
    if (str) {
      if (colon) {
        out += span('property', str) + span('punct', colon);
      } else {
        out += span('string', str);
      }
    } else if (boolVal) {
      out += span('constant', full);
    } else if (/^-?\d/.test(full)) {
      out += span('number', full);
    } else {
      out += span('punct', full);
    }
    last = m.index + full.length;
  }
  if (last < code.length) out += escapeHtml(code.slice(last));
  return out;
}

function highlightYaml(code) {
  return code
    .split('\n')
    .map((line) => {
      if (/^\s*#/.test(line)) return span('comment', line);
      const kv = line.match(/^(\s*-?\s*)([a-zA-Z0-9_.-]+)(:)(\s*)(.*)$/);
      if (kv) {
        const [, indent, key, colon, space, rest] = kv;
        let valHtml = escapeHtml(rest);
        if (/^#/.test(rest)) valHtml = span('comment', rest);
        else if (/^["'].*["']$/.test(rest)) valHtml = span('string', rest);
        else if (/^(true|false|null|~)$/i.test(rest)) valHtml = span('constant', rest);
        else if (/^-?\d+(\.\d+)?$/.test(rest)) valHtml = span('number', rest);
        else if (rest) valHtml = span('string', rest);
        return escapeHtml(indent) + span('property', key) + span('punct', colon) + escapeHtml(space) + valHtml;
      }
      return escapeHtml(line);
    })
    .join('\n');
}

function highlightHtml(code) {
  const tokenRe = /<!--[\s\S]*?-->|<\/?[a-zA-Z][a-zA-Z0-9-]*|\/?>|([@:v-]?[a-zA-Z0-9_.:-]+)(=)("[^"]*"|'[^']*')/g;
  let out = '';
  let last = 0;
  for (const m of code.matchAll(tokenRe)) {
    if (m.index > last) out += escapeHtml(code.slice(last, m.index));
    const [full, attrName, eq, attrVal] = m;
    if (full.startsWith('<!--')) {
      out += span('comment', full);
    } else if (attrName) {
      out += span('property', attrName) + span('punct', eq) + span('string', attrVal);
    } else if (full.startsWith('<')) {
      const prefix = full.startsWith('</') ? '</' : '<';
      const tag = full.slice(prefix.length);
      out += span('punct', prefix) + span('keyword', tag);
    } else {
      out += span('punct', full);
    }
    last = m.index + full.length;
  }
  if (last < code.length) out += escapeHtml(code.slice(last));
  return out;
}

function highlightCss(code) {
  const tokenRe = /\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[0-9a-fA-F]{3,8}\b|--[a-zA-Z0-9-]+|@[a-zA-Z-]+|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|ms|s|deg|fr)?\b|([a-zA-Z-]+)(\s*:)|[{}();:,]/g;
  let out = '';
  let last = 0;
  for (const m of code.matchAll(tokenRe)) {
    if (m.index > last) out += escapeHtml(code.slice(last, m.index));
    const [full, prop, colon] = m;
    if (full.startsWith('/*')) out += span('comment', full);
    else if (full.startsWith('"') || full.startsWith("'")) out += span('string', full);
    else if (full.startsWith('#') || /^\d/.test(full)) out += span('number', full);
    else if (full.startsWith('@')) out += span('keyword', full);
    else if (full.startsWith('--')) out += span('property', full);
    else if (prop) out += span('property', prop) + span('punct', colon);
    else out += span('punct', full);
    last = m.index + full.length;
  }
  if (last < code.length) out += escapeHtml(code.slice(last));
  return out;
}

function highlightGenericCode(code, family) {
  const kwSet = KEYWORDS[family] || KEYWORDS.js;
  const isSql = family === 'sql';
  const isPy = family === 'python';
  const isBash = family === 'bash';

  const commentPart = isPy || isBash
    ? '#[^\\n]*'
    : isSql
      ? '--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/'
      : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/';

  const stringPart = isPy
    ? '"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|f?"(?:\\\\.|[^"\\\\])*"|f?\'(?:\\\\.|[^\'\\\\])*\''
    : '`(?:\\\\.|[^`\\\\])*`|"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'';

  const tokenRe = new RegExp(
    `(${commentPart})|(${stringPart})|(@[a-zA-Z_][\\w.]*)|(\\$\\{?[a-zA-Z_][\\w]*\\}?)|(\\b0x[0-9a-fA-F]+\\b|\\b\\d+(?:_\\d+)*(?:\\.\\d+)?\\b)|(\\b[a-zA-Z_][\\w]*\\b)(?=\\s*\\()|(\\b[a-zA-Z_][\\w]*\\b)|([=+\\-*/<>!&|?:]+)`,
    'g'
  );

  let out = '';
  let last = 0;

  for (const m of code.matchAll(tokenRe)) {
    if (m.index > last) out += escapeHtml(code.slice(last, m.index));
    const [full, comment, str, decorator, envVar, num, fnCall, ident, op] = m;

    if (comment) {
      out += span('comment', full);
    } else if (str) {
      out += span('string', full);
    } else if (decorator) {
      out += span('decorator', full);
    } else if (envVar) {
      out += span('property', full);
    } else if (num) {
      out += span('number', full);
    } else if (fnCall) {
      const check = isSql ? fnCall.toUpperCase() : fnCall;
      if (kwSet.has(check)) out += span('keyword', fnCall);
      else out += span('function', fnCall);
    } else if (ident) {
      const check = isSql ? ident.toUpperCase() : ident;
      if (kwSet.has(check)) {
        out += span('keyword', ident);
      } else if (CONSTANTS.has(ident)) {
        out += span('constant', ident);
      } else if (BUILTIN_TYPES.has(ident) || (!isSql && /^[A-Z][a-zA-Z0-9_]+$/.test(ident))) {
        out += span('type', ident);
      } else {
        out += escapeHtml(ident);
      }
    } else if (op) {
      out += span('operator', full);
    } else {
      out += escapeHtml(full);
    }

    last = m.index + full.length;
  }

  if (last < code.length) out += escapeHtml(code.slice(last));
  return out;
}

function highlightTextFormula(code) {
  // Subtle highlighting for formulas / architecture ASCII diagrams in ```text blocks
  return code
    .split('\n')
    .map((line) => {
      const commentIdx = line.indexOf('#');
      const mainPart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
      const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

      const highlightedMain = escapeHtml(mainPart)
        .replace(/^(\s*[A-Za-zÀ-ÿ0-9 /_-]+?)(\s*=)/, '<span class="tok-property">$1</span><span class="tok-operator">$2</span>')
        .replace(/(&rarr;|→|←|×|\+|-|\/|\(|\))/g, '<span class="tok-operator">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?%?)\b/g, '<span class="tok-number">$1</span>');

      return highlightedMain + (commentPart ? span('comment', commentPart) : '');
    })
    .join('\n');
}

export function highlightCode(code, lang = 'text') {
  const formatted = formatCodeForDisplay(code, lang);
  const norm = normalizeLang(lang);

  if (norm === 'json') return highlightJson(formatted);
  if (norm === 'yaml') return highlightYaml(formatted);
  if (norm === 'html') return highlightHtml(formatted);
  if (norm === 'css') return highlightCss(formatted);
  if (norm === 'typescript' || norm === 'javascript') return highlightGenericCode(formatted, 'js');
  if (norm === 'python') return highlightGenericCode(formatted, 'python');
  if (norm === 'sql') return highlightGenericCode(formatted, 'sql');
  if (norm === 'bash') return highlightGenericCode(formatted, 'bash');
  if (norm === 'go' || norm === 'java' || norm === 'csharp') return highlightGenericCode(formatted, 'clike');
  return highlightTextFormula(formatted);
}
