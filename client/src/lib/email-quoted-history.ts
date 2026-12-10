// Mail providers store the whole reply chain in the plain-text body. Split it
// only for presentation so forwarding and the source record retain the original.
const replyHeader = /^(?:On [^\n]{1,300}(?:\n[^\n]{0,200}){0,2}?\bwrote:[ \t]*$|-{2,}[ \t]*Original Message[ \t]*-{2,}[ \t]*$|(?:_{5,}[ \t]*\n+)?From:[^\n]+\n(?:[ \t]*\n)*(?:Sent|Date):[^\n]+\n(?:[ \t]*\n)*To:)/im;

export function splitEmailHistory(body: string) {
  const text = body.replace(/\r\n?/g, "\n").trimEnd();
  const header = replyHeader.exec(text);
  // A quote followed by an unquoted response can be an inline or bottom reply.
  // Keep mixed replies visible rather than folding the author's contribution.
  if (header) {
    const tail = text.slice(header.index + header[0].length).trimStart();
    if (!tail.startsWith(">") || tail.split("\n").every(line => !line.trim() || line.trimStart().startsWith(">"))) {
      const current = text.slice(0, header.index).trimEnd();
      if (current) return { current, quoted: text.slice(header.index) };
    }
  } else {
    const lines = text.split("\n");
    let start = lines.length;
    while (start && (!lines[start - 1].trim() || lines[start - 1].trimStart().startsWith(">"))) start--;
    if (start > 0 && start < lines.length) {
      return { current: lines.slice(0, start).join("\n").trimEnd(), quoted: lines.slice(start).join("\n").trimStart() };
    }
  }
  return { current: body, quoted: "" };
}
