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

test("choosing a path and sending each start the next AI draft on the current plan", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  const email = "avery@example.test";
  const now = new Date().toISOString();
  const lead = {
    email, key: "email:" + email, name: "Avery Ellis", stage: "interested", automatic: "interested",
    manual: false, reason: "Requested details", firstAt: now, at: now, lastInboundAt: now,
    company: "", country: "", phone: "",
  };
  let outreach: PartnerPlan | undefined;
  const actions: string[] = [];
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const reply = (json: unknown) => route.fulfill({ json });
    if (path === "/api/auth/me") return reply({ role: "admin", email: "staff@example.test" });
    if (path === "/api/crm/inbox/pipeline")
      return reply({ rows: [{ ...lead, outreach }], total: 1, counts: { interested: 1 }, outreachCounts: { all: 1, due: 1 } });
    if (path === "/api/crm/inbox/card")
      return reply({ lead, directoryOrigins: [], campaigns: [], details: [], notes: [] });
    if (path === "/api/crm/inbox/conversation") return reply({ lead, events: [], campaigns: {}, blocked: false });
    if (path === "/api/crm/inbox/partner-outreach") {
      const body = route.request().postDataJSON();
      actions.push(body.action);
      if (body.revision !== (outreach?.revision ?? null))
        return route.fulfill({ status: 409, json: { message: "This lead changed." } });
      const step = outreach?.history.length ?? 0;
      const revision = randomUUID();
      if (body.action === "start")
        outreach = { email, track: body.track, history: [], revision, dueAt: now, paused: false, reviewedAt: now };
      else if (body.action === "draft")
        outreach = { ...outreach!, revision, draft: { subject: "Step " + (step + 1), text: "AI email " + (step + 1),
          ai: { at: now, excerpt: "Tell me more", writtenAt: new Date().toISOString(), followUp: step > 0 } } };
      else if (body.action === "send")
        outreach = { ...outreach!, revision, draft: undefined, history: [...outreach!.history, { kind: "sent", track: "consultant", by: "staff", at: now }] };
      return reply({ outreach });
    }
    return reply([]);
  });
  await page.goto("/crm/pipeline");
  await page.locator(".nd-identity > span").click();
  const dialog = page.getByRole("dialog");
  const message = dialog.getByRole("textbox", { name: "Message", exact: true });
  await dialog.getByRole("button", { name: /Immigration consultant/ }).click();
  for (let step = 1; step <= 4; step++) {
    await expect(message).toHaveValue("AI email " + step);
    await expect(dialog).toContainText(step === 1 ? "AI draft answering" : "AI follow-up to");
    if (step > 1) await expect(dialog).toContainText("Email sent.");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    if (step === 2) await page.screenshot({ path: test.info().outputPath("follow-up.png") });
    await dialog.getByRole("button", { name: "Review email" }).click();
    await dialog.getByRole("button", { name: "Send email now" }).click();
  }
  await expect(dialog).toContainText("All four steps are finished");
  expect(actions).toEqual(["start", ...Array(4).fill(["draft", "send"]).flat()]);
});

for (const outcome of ["draft", "unavailable"] as const) {
  test(`opening a lead who emailed writes an AI reply for step 1: ${outcome}`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    const email = "avery@example.test";
    const now = new Date().toISOString();
    const lead = {
      email, key: "email:" + email, name: "Avery Ellis", stage: "interested", automatic: "interested",
      manual: false, reason: "Requested details", firstAt: now, at: now, lastInboundAt: now,
      company: "", country: "", phone: "",
    };
    let outreach: PartnerPlan = {
      email, track: "consultant", history: [], revision: randomUUID(), dueAt: now, paused: false, reviewedAt: now,
    };
    const actions: string[] = [];
    let release = () => {};
    const written = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      const reply = (json: unknown) => route.fulfill({ json });
      if (path === "/api/auth/me") return reply({ role: "admin", email: "staff@example.test" });
      if (path === "/api/crm/inbox/pipeline")
        return reply({ rows: [{ ...lead, outreach }], total: 1, counts: { interested: 1 }, outreachCounts: { all: 1, due: 1 } });
      if (path === "/api/crm/inbox/card")
        return reply({ lead, directoryOrigins: [], campaigns: [], details: [], notes: [] });
      if (path === "/api/crm/inbox/conversation") return reply({ lead, events: [], campaigns: {}, blocked: false });
      if (path === "/api/crm/inbox/partner-outreach") {
        const body = route.request().postDataJSON();
        actions.push(body.action);
        expect(body.revision).toBe(outreach.revision);
        await written;
        if (outcome === "unavailable")
          return route.fulfill({ status: 503, json: { message: "The AI draft isn’t available right now." } });
        outreach = {
          ...outreach, revision: randomUUID(),
          draft: { subject: "Your pool route question", text: "A reply to Avery.", ai: { at: now, excerpt: "How many pools are on a route?" } },
        };
        return reply({ outreach });
      }
      return reply([]);
    });
    await page.goto("/crm/pipeline");
    await page.locator(".nd-identity > span").click();
    const dialog = page.getByRole("dialog");
    const message = dialog.getByRole("textbox", { name: "Message", exact: true });
    await expect(dialog).toContainText("Reading their email and writing a reply");
    await expect(message).toHaveCount(0);
    release();
    if (outcome === "draft") {
      await expect(message).toHaveValue("A reply to Avery.");
      await expect(dialog).toContainText("How many pools are on a route?");
      await page.screenshot({ path: test.info().outputPath("ai-draft.png") });
      const number = await dialog.locator(".nd-sequence-number").first().boundingBox();
      expect(number!.width).toBeLessThan(24);
      await dialog.getByRole("button", { name: "Use the standard introduction" }).click();
    } else await expect(dialog.getByRole("alert")).toContainText("isn’t available");
    await expect(message).toHaveValue(/commission on eligible referrals/);
    // Reopening keeps the saved draft; nothing is sent without a click.
    expect(actions).toEqual(["draft"]);
    if (outcome === "draft") {
      await page.keyboard.press("Escape");
      await page.locator(".nd-identity > span").click();
      await expect(message).toHaveValue("A reply to Avery.");
      expect(actions).toEqual(["draft"]);
    }
  });
}
