import { defaultIntroTemplate, introPreference } from "../shared/instant-intro";
import { Router, type ErrorRequestHandler } from "express";
import { z } from "zod";
import { pool } from "./db";
import { settingInput } from "../shared/mail-personalization";

export const mailPersonalizationSchema = `CREATE TABLE IF NOT EXISTS staff_mail_preferences (
  owner text NOT NULL, id uuid NOT NULL, setting jsonb NOT NULL, PRIMARY KEY(owner,id)
); CREATE TABLE IF NOT EXISTS staff_mailbox_splits (
 owner text NOT NULL, account uuid NOT NULL, id uuid NOT NULL, rule jsonb NOT NULL, PRIMARY KEY(owner,account,id)
); CREATE TABLE IF NOT EXISTS staff_instant_intro_preferences (owner text PRIMARY KEY, template text NOT NULL)`;

export function personalMailRouter(primaryEmail: string) {
  const router = Router();
  router.use((req, res, next) => {
    if (!req.session?.adminId)
      return res.status(401).json({ message: "Staff login required." });
    res.locals.owner =
      req.session.adminId === "admin" ? primaryEmail : req.session.adminId;
    res.set("Cache-Control", "private, no-store");
    next();
  });
  router.get("/instant-intro", async (_req, res) => {
    const result = await pool.query("SELECT template FROM staff_instant_intro_preferences WHERE owner=$1", [res.locals.owner]);
    res.json({ template: result.rows[0]?.template ?? defaultIntroTemplate });
  });
  router.put("/instant-intro", async (req, res) => {
    if (!req.is("application/json")) return res.sendStatus(415);
    const parsed = introPreference.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Enter an introduction message of up to 12,000 characters." });
    await pool.query(`INSERT INTO staff_instant_intro_preferences(owner,template) VALUES($1,$2)
      ON CONFLICT(owner) DO UPDATE SET template=EXCLUDED.template`, [res.locals.owner, parsed.data.template]);
    res.json(parsed.data);
  });
  router.get("/", async (_req, res) => {
    const result = await pool.query(
      `SELECT owner,id,setting FROM staff_mail_preferences WHERE owner=$1
       OR (setting->>'kind'='snippet' AND setting->>'visibility'='team')
       ORDER BY lower(setting->>'name'),owner,id`,
      [res.locals.owner],
    );
    res.json(result.rows.map((row) => ({ ...row.setting, id: row.id,
      ...(row.owner !== res.locals.owner ? { sharedBy: row.owner } : {}),
    })));
  });
  router.param("id", (_req, res, next, id) => {
    if (!z.string().uuid().safeParse(id).success)
      return res.status(400).json({ message: "Invalid setting ID." });
    next();
  });
  router.put("/:id", async (req, res) => {
    if (!req.is("application/json"))
      return res.status(415).json({ message: "Send a JSON setting." });
    const parsed = settingInput.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ message: parsed.error.issues[0].message });
    const setting = parsed.data;
    await pool.query(
      `INSERT INTO staff_mail_preferences(owner,id,setting) VALUES($1,$2,$3)
      ON CONFLICT(owner,id) DO UPDATE SET setting=EXCLUDED.setting`,
      [res.locals.owner, req.params.id, setting],
    );
    res.json({ ...setting, id: req.params.id });
  });
  router.delete("/:id", async (req, res) => {
    await pool.query(
      "DELETE FROM staff_mail_preferences WHERE owner=$1 AND id=$2",
      [res.locals.owner, req.params.id],
    );
    res.sendStatus(204);
  });
  const errors: ErrorRequestHandler = (_err, _req, res, _next) => {
    res
      .status(503)
      .json({
        message: "Couldn’t access your mail preferences. Please try again.",
      });
  };
  router.use(errors);
  return router;
}
