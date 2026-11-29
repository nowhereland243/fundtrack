/**
 * RFC-4180 CSV builder with formula-injection neutralization (CWE-1236).
 */

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;
const PLAIN_NUMBER_RE = /^-?\d+(\.\d+)?$/;

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let str = String(value);
  let neutralized = false;

  if (FORMULA_PREFIX_RE.test(str) && !PLAIN_NUMBER_RE.test(str.trim())) {
    str = `'${str}`;
    neutralized = true;
  }

  if (neutralized || /[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers, rows) {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}
