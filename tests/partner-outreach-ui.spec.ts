import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { PartnerPlan } from "../shared/partner-outreach";

for (const [track, width] of [
  ["attorney", 375],
  ["consultant", 1366],
] as const) {
  test(`manual partner outreach for an immigration ${track} at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const email = "avery@example.test";
    const now = new Date().toISOString();
    const lead = {
      email,
      key: "email:" + email,
      name: "Avery Ellis",
      stage: "interested",
      automatic: "interested",
      manual: false,
      reason: "Requested details",
      firstAt: now,
      at: now,
      company: "",
      country: "",
      phone: "",
    };
    let outreach: PartnerPlan | undefined;
    const actions: string[] = [];
    const unexpected: string[] = [];
    await page.route("**/api/**", async (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      const reply = (json: unknown) => route.fulfill({ json });
      if (path === "/api/auth/me") return reply({ role: "admin", email: "staff@example.test" });
      if (path === "/api/crm/inbox/pipeline") {
        const due = !!outreach && !outreach.history.length;
        const rows = req.postDataJSON().outreach === "due" && !due ? [] : [{ ...lead, outreach }];
        return reply({
          rows,
          total: rows.length,
          counts: { interested: 1 },
          outreachCounts: { all: Number(!!outreach), due: Number(due) },
        });
      }
      if (path === "/api/crm/inbox/card")
        return reply({ lead, directoryOrigins: [], campaigns: [], details: [], notes: [] });
      if (path === "/api/crm/inbox/conversation")
        return reply({ lead, events: [], campaigns: {}, blocked: false });
      if (path === "/api/crm/inbox/partner-outreach") {
        const body = req.postDataJSON();
        actions.push(body.action);
        expect(body.key).toBe(lead.key);
        expect(body.email).toBe(email);
        expect(body.revision).toBe(outreach?.revision ?? null);
        if (body.action === "start") {
          expect(body.track).toBe(track);
          outreach = {
            email,
            track,
            history: [],
            revision: randomUUID(),
            dueAt: now,
            paused: false,
            reviewedAt: now,
          };
        } else if (body.action === "send" && outreach) {
          expect(body).toMatchObject({
            confirmed: true,
            subject: "Edited subject",
            text: "A personal note.",
          });
          outreach.history.push({ kind: "sent", track, by: "staff", at: now });
          outreach.revision = randomUUID();
          outreach.dueAt = new Date(Date.now() + 3 * 86400000).toISOString();
        } else unexpected.push(body.action);
        return reply({ outreach });
      }
      if (req.method() !== "GET" || /assistant|suggestion/.test(path)) unexpected.push(path);
      return reply([]);
    });
    await page.goto("/crm/pipeline");
    await page.locator(".nd-identity > span").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Choose a path");
    expect(actions).toEqual([]);
    await dialog.getByRole("button", { name: new RegExp("Immigration " + track) }).click();
    expect(
      (await dialog.getByRole("textbox", { name: "Message", exact: true }).inputValue()).includes(
        "commission",
      ),
    ).toBe(track === "consultant");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Outreach due 1/ }).click();
    await page.getByRole("button", { name: /Open lead/ }).click();
    await dialog.getByRole("textbox", { name: "Subject", exact: true }).fill("Edited subject");
    await dialog.getByRole("textbox", { name: "Message", exact: true }).fill("A personal note.");
    await dialog.getByRole("button", { name: "Review email" }).click();
    await expect(dialog).toContainText("A personal note.");
    expect(actions).toEqual(["start"]);
    await dialog.getByRole("button", { name: "Send email now" }).click();
    await expect(dialog).toContainText("Step 2 of 4");
    await expect(page.locator(".nd-grid article")).toHaveCount(0);
    await expect(dialog.getByRole("textbox", { name: "Message", exact: true })).toHaveValue(/pool/i);
    expect(await dialog.getByRole("region").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
    expect(actions).toEqual(["start", "send"]);
    expect(unexpected).toEqual([]);
  });
}
