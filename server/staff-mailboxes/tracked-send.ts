import { MailError, type MailAccess } from "./access";
import { providerRequest } from "./provider";
import { trackedMime, trackedBody } from "./tracked-mime";

export async function sendTrackedPrivateDraft(
  access: MailAccess,
  draftId: string,
  pixel: string,
  threadId: string,
  expectedVersion: string,
) {
  if (access.transport === "imap") {
    const { sendImapDraft } = await import("./imap");
    const sent = await sendImapDraft(access, draftId, {
      pixel,
      expectedVersion,
    });
    return { threadId: sent.threadId, messageKey: draftId };
  }
  const path = encodeURIComponent(draftId);
  if (access.provider === "google") {
    const draft = await providerRequest(
      access,
      "/drafts/" + path + "?format=raw",
    );
    if (draft.message?.id !== expectedVersion)
      throw new MailError(409, "The draft changed. Review it before sending.");
    const raw = await trackedMime(
      Buffer.from(draft.message.raw, "base64url"),
      pixel,
      true,
    );
    const sent = await providerRequest(access, "/drafts/send", "POST", {
      id: draftId,
      message: { raw: raw.toString("base64url"), threadId },
    });
    if (!sent.id)
      throw new MailError(
        502,
        "The mailbox did not confirm the sent message ID.",
      );
    return {
      threadId: String(sent.threadId || threadId),
      messageKey: String(sent.id),
    };
  }
  const messagePath = "/messages/" + path;
  const draft = await providerRequest(
    access,
    messagePath + "?$select=body,changeKey,isDraft",
    "GET",
    undefined,
    { html: true },
  );
  if (!draft.isDraft || draft.changeKey !== expectedVersion)
    throw new MailError(409, "The draft changed. Review it before sending.");
  const original = draft.body?.content ?? "";
  await providerRequest(
    access,
    messagePath,
    "PATCH",
    {
      body: {
        contentType: "HTML",
        content: trackedBody(
          original,
          draft.body?.contentType?.toLowerCase() === "html",
          pixel,
        ),
      },
    },
    { ifMatch: draft["@odata.etag"] },
  );
  await providerRequest(access, messagePath + "/send", "POST");
  return { threadId, messageKey: draftId };
}
