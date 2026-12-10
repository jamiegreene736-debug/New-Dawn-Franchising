import assert from "node:assert/strict";
import test from "node:test";
import MailComposer from "nodemailer/lib/mail-composer";
import { simpleParser } from "mailparser";
import { sendTrackedPrivateDraft } from "../server/staff-mailboxes/tracked-send";
import { trackedMime } from "../server/staff-mailboxes/tracked-mime";
import { stripBlindCopyHeader } from "../server/staff-mailboxes/imap";

const pixel =
  "https://example.test/l/mail/815d604d-62cd-49b7-8ce6-004cd25d9d71.gif";
test("tracked Gmail preserves attachment bytes, Bcc, threading and plain text when updating at send", async () => {
  const mime = new MailComposer({
    from: "sender@example.test",
    bcc: "recipient@example.test",
    subject: "Terms",
    text: "Private draft",
    inReplyTo: "<parent@example.test>",
    messageId: "<draft@example.test>",
    attachments: [
      { filename: "terms.pdf", content: Buffer.from([0, 1, 2, 255]) },
    ],
  }).compile();
  mime.keepBcc = true;
  const raw = (await mime.build()).toString("base64url");
  const originalFetch = global.fetch;
  const paths: string[] = [];
  try {
    global.fetch = async (url, init) => {
      const path = new URL(String(url)).pathname;
      paths.push(path);
      if (path.endsWith("/drafts/item"))
        return Response.json({ message: { id: "v1", raw } });
      assert.ok(path.endsWith("/drafts/send"));
      const body = JSON.parse(init?.body as string);
      assert.equal(body.id, "item");
      assert.equal(body.message.threadId, "thread1");
      const mail = await simpleParser(
        Buffer.from(body.message.raw, "base64url"),
      );
      assert.match(String(mail.html), /815d604d/);
      assert.equal(mail.inReplyTo, "<parent@example.test>");
      assert.match(mail.text!, /Private draft/);
      assert.equal(mail.attachments[0].content.toString("hex"), "000102ff");
      assert.equal(
        Array.isArray(mail.bcc)
          ? mail.bcc[0].value[0].address
          : mail.bcc?.value[0]?.address,
        "recipient@example.test",
      );
      return Response.json({ id: "sent1", threadId: "thread1" });
    };
    const account = {
      provider: "google" as const,
      email: "sender@example.test",
      accessToken: "fixture",
    };
    assert.deepEqual(
      await sendTrackedPrivateDraft(account, "item", pixel, "thread1", "v1"),
      { threadId: "thread1", messageKey: "sent1" },
    );
    await assert.rejects(
      sendTrackedPrivateDraft(account, "item", pixel, "thread1", "outdated"),
      /draft changed/i,
    );
    assert.equal(paths.filter((path) => path.endsWith("/send")).length, 1);
    const smtp = await simpleParser(
      await trackedMime(Buffer.from(raw, "base64url"), pixel, false),
    );
    assert.equal(smtp.bcc, undefined);
    assert.equal(smtp.attachments[0].content.toString("hex"), "000102ff");
  } finally {
    global.fetch = originalFetch;
  }
});
test("Graph tracking preserves native HTML and attachments by updating only the body on the expected version", async () => {
  const originalFetch = global.fetch;
  const calls: string[] = [];
  try {
    global.fetch = async (_url, init) => {
      calls.push(init?.method ?? "GET");
      if (init?.method === "GET") {
        assert.match(
          new Headers(init.headers).get("Prefer")!,
          /body-content-type="html"/,
        );
        return Response.json({
          isDraft: true,
          changeKey: "v3",
          "@odata.etag": 'W/"v3"',
          body: { contentType: "html", content: "<body><b>Message</b></body>" },
        });
      }
      if (init?.method === "PATCH") {
        assert.equal(new Headers(init.headers).get("If-Match"), 'W/"v3"');
        const payload = JSON.parse(init.body as string);
        assert.deepEqual(Object.keys(payload), ["body"]);
        assert.match(payload.body.content, /<b>Message<\/b><img/);
      }
      return new Response(null, { status: 202 });
    };
    assert.deepEqual(
      await sendTrackedPrivateDraft(
        {
          provider: "microsoft",
          email: "sender@example.test",
          accessToken: "fixture",
        },
        "draft1",
        pixel,
        "thread1",
        "v3",
      ),
      { threadId: "thread1", messageKey: "draft1" },
    );
    assert.deepEqual(calls, ["GET", "PATCH", "POST"]);
  } finally {
    global.fetch = originalFetch;
  }
});
test("SMTP strips only the Bcc header and its continuation", () => {
  const raw = Buffer.from(
    "To: team@example.test\r\nBcc: hidden@example.test,\r\n more@example.test\r\nSubject: Header example\r\n\r\nBcc: leave this body text intact.\r\n",
  );
  assert.equal(
    stripBlindCopyHeader(raw).toString(),
    "To: team@example.test\r\nSubject: Header example\r\n\r\nBcc: leave this body text intact.\r\n",
  );
});
