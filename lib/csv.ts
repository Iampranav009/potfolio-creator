function cell(value: string) {
  // Quoting alone does not prevent spreadsheets from treating imported text as a formula.
  const literal = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u.test(value) ? "'" + value : value;
  return '"' + literal.replaceAll('"', '""') + '"';
}

export function csvDocument(rows: readonly (readonly string[])[]) {
  return rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
