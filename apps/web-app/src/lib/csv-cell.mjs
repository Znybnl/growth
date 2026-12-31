export function encodeCsvCell(value) {
  let text = value == null ? "" : String(value);
  // Spreadsheet import can interpret formula-looking cells even after whitespace.
  if (/^[\s\u0000-\u001f]*[=+@\-\t\r\n＝＋＠－]/u.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
