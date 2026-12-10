import { Router } from "express";
import { z } from "zod";
import { pool } from "../db";
import { providerSplitRule } from "../../shared/provider-splits";
export function providerSplitsRouter() {
  const router = Router({ mergeParams: true });
  router.get("/", async (req, res) => {
    const { account } = req.params as { account: string };
    const { rows } = await pool.query(
      "SELECT id,rule FROM staff_mailbox_splits WHERE owner=$1 AND account=$2 ORDER BY lower(rule->>'name'), id",
      [res.locals.owner, account],
    );
    res.json({ items: rows.map((r) => ({ ...r.rule, id: r.id })) });
  });
  router.put("/:id", async (req, res) => {
    const { account, id } = req.params as { account: string; id: string };
    z.string().uuid().parse(id);
    const rule = providerSplitRule.parse(req.body);
    await pool.query(
      `INSERT INTO staff_mailbox_splits (owner,account,id,rule) VALUES($1,$2,$3,$4)
      ON CONFLICT(owner,account,id) DO UPDATE SET rule=EXCLUDED.rule`,
      [res.locals.owner, account, id, rule],
    );
    res.json({ ...rule, id });
  });
  router.delete("/:id", async (req, res) => {
    const { account, id } = req.params as { account: string; id: string };
    z.string().uuid().parse(id);
    await pool.query(
      "DELETE FROM staff_mailbox_splits WHERE owner=$1 AND account=$2 AND id=$3",
      [res.locals.owner, account, id],
    );
    res.sendStatus(204);
  });
  return router;
}
