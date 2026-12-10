import { Router } from "express";
import { z } from "zod";
import { aiCategories, type CustomAiLabel } from "../shared/inbox-assistant";
import {
  staffMailboxOwner,
  getStaffMailboxAccess,
  MailError,
} from "./staff-mailboxes/access";
import { pool } from "./db";

export async function customLabels(
  owner: string,
  scope: string,
): Promise<CustomAiLabel[]> {
  const result = await pool.query(
    "SELECT custom_labels FROM staff_mail_ai_settings WHERE owner_id=$1 AND scope=$2",
    [owner, scope],
  );
  return result.rows[0]?.custom_labels ?? [];
}
export const customLabelList = z
  .array(
    z.object({
      name: z.string().trim().min(1).max(40),
      description: z.string().trim().min(1).max(200),
    }),
  )
  .max(8)
  .refine((labels) => {
    const all = [...aiCategories, ...labels.map((l) => l.name)].map((n) =>
      n.toLowerCase(),
    );
    return new Set(all).size === all.length;
  });
export function customLabelRoutes() {
  const router = Router();
  const account = z.object({ accountId: z.uuid().optional() });
  router.get("/custom-labels", async (req, res) => {
    const { accountId } = account.parse(req.query),
      owner = staffMailboxOwner(req);
    if (accountId) await getStaffMailboxAccess(owner, accountId);
    res.json({ labels: await customLabels(owner, accountId ?? "crm") });
  });
  router.post("/custom-labels", async (req, res) => {
    const { accountId } = account.parse(req.body),
      owner = staffMailboxOwner(req);
    if (accountId) await getStaffMailboxAccess(owner, accountId);
    const result = customLabelList.safeParse(req.body.labels);
    if (!result.success)
      throw new MailError(
        400,
        "Each custom label needs a unique name and a description.",
      );
    await pool.query(
      `INSERT INTO staff_mail_ai_settings(owner_id,scope,custom_labels) VALUES($1,$2,$3::jsonb)
      ON CONFLICT(owner_id,scope) DO UPDATE SET custom_labels=EXCLUDED.custom_labels`,
      [owner, accountId ?? "crm", JSON.stringify(result.data)],
    );
    res.json({ labels: result.data });
  });
  return router;
}
