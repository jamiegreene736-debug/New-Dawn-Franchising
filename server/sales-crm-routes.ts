import { Router, type ErrorRequestHandler } from "express";
import { z } from "zod";
import addressparser from "nodemailer/lib/addressparser";
import { readLead } from "./lead-inbox-store";
import { getStaffMailboxAccess } from "./staff-mailboxes/access";
import { readMailThread } from "./staff-mailboxes/provider";
import { availableCrms, lookupContact, publicConnection } from "./sales-crm";
import type { MailMessage } from "../shared/staff-mailboxes";

const resource = z.string().trim().min(1).max(4096).refine(v => v !== "." && v !== ".." && !/[\u0000-\u001f]/.test(v));
const context = z.union([
  z.object({ leadKey: z.string().regex(/^(email:|tel:|record:).+/).max(400) }).strict(),
  z.object({ account:resource,thread:resource,message:resource }).strict(),
]);
export function contactEmail(message: MailMessage | undefined, mailbox: string) {
  if (!message || message.isDraft || message.draftId || message.trashed) return null;
  const own = mailbox.toLowerCase();
  const from = addressparser(message.from,{flatten:true}).map(v => v.address.trim().toLowerCase());
  if (from.length !== 1) return null;
  const choices = from[0] === own || message.sentByMailbox
    ? addressparser(message.to,{flatten:true}).map(v => v.address.trim().toLowerCase())
    : from;
  const external = [...new Set(choices.filter(e => e !== own))];
  return external.length === 1 && z.email().safeParse(external[0]).success ? external[0] : null;
}
export function salesCrmRouter(primaryEmail: string) {
  const router = Router();
  router.use((req,res,next) => {
    if (!req.session?.adminId) { res.sendStatus(401); return; }
    res.locals.staff = req.session.adminId === "admin" ? primaryEmail : req.session.adminId;
    res.set("Cache-Control","private, no-store");
    next();
  });
  router.get("/", (_req,res) => {
    res.json({connections:availableCrms(res.locals.staff).map(publicConnection)});
  });
  router.post("/:id/lookup", async (req,res) => {
    if (!req.is("application/json")) { res.sendStatus(415); return; }
    const cfg = availableCrms(res.locals.staff).find(c => c.id === req.params.id);
    if (!cfg) { res.sendStatus(404); return; }
    const input = context.parse(req.body);
    let email: string | null;
    if ("leadKey" in input) {
      email = (await readLead(input.leadKey))?.lead.email || null;
    } else {
      const mailbox = await getStaffMailboxAccess(res.locals.staff,input.account);
      const thread = await readMailThread(mailbox,input.thread);
      email = contactEmail(thread.find(m => m.id === input.message),mailbox.email);
    }
    if (!email) { res.status(404).json({message:"This selection has no single contact email available."}); return; }
    res.json({contact:await lookupContact(cfg,email,process.env[cfg.secretEnv]!)});
  });
  router.use(((error,_req,res,_next) => {
    const status = error instanceof z.ZodError ? 400 : error?.status === 404 ? 404 : 502;
    res.status(status).json({message: status === 400 ? "The lookup request is invalid." : status === 404 ? "Contact unavailable." : "Sales CRM lookup unavailable. Check the connection and retry."});
  }) as ErrorRequestHandler);
  return router;
}
