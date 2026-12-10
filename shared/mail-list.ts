// Mailing lists advertise their management page or unsubscribe address in angle brackets.
export function mailingListAction(header: string) {
  let email: { kind: "email"; address: string; subject: string; body: string } | undefined;
  for (const match of header.slice(0, 8192).matchAll(/<([^<>\s]+)>/g)) {
    try {
      const url = new URL(match[1]);
      if (url.protocol === "https:" && !url.username && !url.password && !url.port) {
        return { kind: "website" as const, href: url.href, host: url.hostname };
      }
      if (url.protocol !== "mailto:" || email) continue;
      const address = decodeURIComponent(url.pathname);
      const subject = url.searchParams.get("subject") ?? "Unsubscribe";
      if (!/^[^\s<>@,;?]+@[^\s<>@,;?]+\.[^\s<>@,;?]+$/.test(address) || /[\x00-\x1f]/.test(subject)) continue;
      email = { kind: "email", address, subject: subject.slice(0, 998), body: (url.searchParams.get("body") || "Unsubscribe").slice(0, 2000) };
    } catch {
      continue;
    }
  }
  return email;
}
export type MailingListAction = NonNullable<ReturnType<typeof mailingListAction>>;
