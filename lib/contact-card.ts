// Escape user content so it cannot introduce vCard properties.
export function vcardText(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}
export function contactCard(input: { name: string; phone: string; email?: string; company?: string }) {
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + vcardText(input.name),
    'N:;' + vcardText(input.name) + ';;;', 'TEL;TYPE=CELL:' + input.phone.replace(/[ ()-]/g, '')];
  if (input.email) lines.push('EMAIL;TYPE=INTERNET:' + vcardText(input.email));
  if (input.company) lines.push('ORG:' + vcardText(input.company));
  lines.push('END:VCARD');
  return lines.map(line => {
    let out = '', width = 0;
    for (const char of line) {
      const size = new TextEncoder().encode(char).length;
      if (width + size > 75) { out += '\r\n '; width = 1; }
      out += char; width += size;
    }
    return out;
  }).join('\r\n') + '\r\n';
}
