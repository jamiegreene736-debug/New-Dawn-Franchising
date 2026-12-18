import type { FetchMessageObject, MessageStructureObject } from "imapflow";
import { createHash } from "node:crypto";
import type { MeetingNotice } from "../shared/lead-pipeline";
import { pool } from "./db";
import { prepareInbox } from "./lead-inbox-store";
import { scanInstantlyReplies } from "./lead-inbox-instantly";
import { FRANCHISING_MAILBOX, getSharedMailboxPassword } from "./email-service";
import { createImapClient, closeImapClient } from "./imap-client";

function calendar(part?: MessageStructureObject): boolean {
  return (
    !!part &&
    (/^(text\/calendar|application\/ics)$/i.test(part.type) ||
      /\.ics$/i.test(
        part.dispositionParameters?.filename || part.parameters?.name || "",
      ) ||
      !!part.childNodes?.some(calendar))
  );
}

// Messages remain untrusted. Read only headers and MIME structure. Never
// fetch a remote URL, accept an invitation or create an inbox event from spam.
export function meetingNotice(
  m: FetchMessageObject,
  spam: boolean,
): MeetingNotice | undefined {
  const e = m.envelope;
  const from = e?.from?.[0]?.address?.toLowerCase();
  const at = m.internalDate instanceof Date ? m.internalDate : e?.date;
  if (
    !from ||
    e?.from?.length !== 1 ||
    !at ||
    !Number.isFinite(+at) ||
    m.flags?.has("\\Deleted") ||
    m.flags?.has("\\Draft") ||
    m.labels?.has("\\Sent") ||
    /@(newdawnfranchising|usenewdawn)\.com$/.test(from)
  )
    return;
  const subject = (e.subject || "")
    .replace(/https?:\/\/\S+/gi, "[link]")
    .slice(0, 180);
  if (/^(fwd?|re):/i.test(subject) && !calendar(m.bodyStructure)) return;
  const topic =
    /\b(appointment|strategy session|zoom|meeting|consultation|discovery call|scheduled call|calendar|video call|intro call)\b/i.test(
      subject,
    );
  let kind: MeetingNotice["kind"];
  if (
    /\b(missed (?:our |your |the |scheduled )?(?:meeting|appointment|call|session)|no[- ]show)\b/i.test(
      subject,
    )
  )
    kind = "Missed meeting";
  else if (
    (topic || calendar(m.bodyStructure)) &&
    /cancel[el]*d|rescheduled|declined|updated invitation/i.test(subject)
  )
    kind = "Meeting change";
  else if (topic && /reminder|starting soon|starts in/i.test(subject))
    kind = "Meeting reminder";
  else if (topic && /confirm|booked|scheduled|accepted/i.test(subject))
    kind = "Meeting confirmation";
  else if (
    calendar(m.bodyStructure) ||
    /^(updated )?invitation:|\b(zoom meeting|strategy session|meeting invite|invitation to meet|calendar invite|join (?:your|our) (?:meeting|call))\b/i.test(
      subject,
    )
  )
    kind = "Calendar invitation";
  else return;
  return { at: at.toISOString(), from, subject, kind, spam };
}

type Mail = { notices: Record<string, MeetingNotice> };
const day = 86400000;
async function scanMeetings(previous?: Mail, since?: Date) {
  const pass = await getSharedMailboxPassword();
  if (!pass) throw Error("Shared mailbox unavailable");
  const client = createImapClient(
    {
      host: "imap.gmail.com",
      port: 993,
      secure: true,
      auth: { user: FRANCHISING_MAILBOX, pass },
      logger: false,
    },
    "Pipeline review",
  );
  const cutoff = Date.now() - 30 * day;
  const notices: Mail["notices"] = {};
  try {
    await client.connect();
    const boxes = await client.list();
    for (const use of ["\\All", "\\Junk"]) {
      const folder = boxes.find((b) => b.specialUse === use);
      if (!folder) throw Error("Meeting folder unavailable");
      const spam = use === "\\Junk";
      const start = Math.max(
        cutoff,
        spam || new Date().getUTCDate() !== since?.getUTCDate()
          ? cutoff
          : (since?.getTime() || cutoff) - day,
      );
      // Recheck all of Spam for moves from other folders, and overlap All Mail.
      for (const [id, n] of Object.entries(previous?.notices || {})) {
        if (
          n.spam === spam &&
          Date.parse(n.at) >= cutoff &&
          Date.parse(n.at) < start
        )
          notices[id] = n;
      }
      const lock = await client.getMailboxLock(folder.path, { readOnly: true });
      try {
        for await (const m of client.fetch(
          { since: new Date(start) },
          {
            envelope: true,
            bodyStructure: true,
            internalDate: true,
            flags: true,
            labels: true,
          },
        )) {
          const n = meetingNotice(m, spam);
          if (!n || Date.parse(n.at) < cutoff) continue;
          const id = createHash("sha256")
            .update(
              n.from +
                "|" +
                (m.envelope?.messageId || folder.path + ":" + m.uid),
            )
            .digest("hex");
          notices[id] = n;
        }
      } finally {
        lock.release();
      }
    }
    return { notices };
  } finally {
    await closeImapClient(client, "Pipeline review");
  }
}

// Publish only a complete scan. On failure keep the prior snapshot and show a warning.
async function refresh(kind: "mail" | "instant", interval: number) {
  try {
    await prepareInbox();
    const old = (
      await pool.query("SELECT * FROM pipeline_review_scans WHERE kind=$1", [
        kind,
      ])
    ).rows[0];
    const started = new Date();
    if (old?.checked_at && !old.failed && +started - +old.checked_at < interval)
      return;
    const payload =
      kind === "mail"
        ? await scanMeetings(old?.payload, old?.checked_at)
        : await scanInstantlyReplies();
    await pool.query(
      `INSERT INTO pipeline_review_scans(kind,checked_at,payload) VALUES($1,$2,$3)
      ON CONFLICT(kind) DO UPDATE SET checked_at=excluded.checked_at,payload=excluded.payload,failed=false
      WHERE pipeline_review_scans.checked_at IS NULL OR pipeline_review_scans.checked_at<excluded.checked_at`,
      [kind, started, payload],
    );
    console.info(
      "[pipeline-review]",
      kind,
      "notices" in payload
        ? Object.keys(payload.notices).length
        : {
            scanned: payload.scanned,
            positives: payload.replies.length,
            excluded: payload.excluded,
          },
    );
  } catch {
    console.warn("[pipeline-review]", kind, "scan failed");
    await pool
      .query(
        "INSERT INTO pipeline_review_scans(kind,failed) VALUES($1,true) ON CONFLICT(kind) DO UPDATE SET failed=true",
        [kind],
      )
      .catch(() => {});
  }
}
export function startPipelineScans() {
  for (const kind of ["mail", "instant"] as const) {
    const run = async () => {
      await refresh(kind, kind === "mail" ? 5 * 60000 : 24 * 3600000);
      setTimeout(run, 5 * 60000).unref();
    };
    void run();
  }
}
