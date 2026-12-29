type Cell = string | number | null;

// A cell that starts with = + - @ could run as a formula when opened in Excel, so we neutralize it
const toText = (value: Cell): string => {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
};

const escapeCell = (value: Cell): string => {
  const text = toText(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function downloadCsv(filename: string, rows: Cell[][]) {
  const csv = rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
  // The BOM makes Excel read non-English names correctly
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}