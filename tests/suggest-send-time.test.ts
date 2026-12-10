import assert from "node:assert/strict";
import { test } from "node:test";
import { suggestSendTime } from "../shared/suggest-send-time";

test("recommendations need distinct days of recent activity from the individual recipient", () => {
  const now = new Date(2026, 11, 11, 18); // Friday, local time
  const recipient = "avery@example.test";
  const event = (day: number, from = "Avery <avery@example.test>", hour = 10) =>
    ({ from, date: new Date(2026, 11, day, hour, 15).toISOString() });
  const sparse = [event(2), event(2), event(4), event(7, "someone@else.test"), event(21), event(-92)];
  assert.equal(suggestSendTime(recipient, sparse, now), null);
  const activity = [...sparse, event(8)];
  assert.equal(suggestSendTime(recipient + ",other@example.test", activity, now), null);
  assert.deepEqual(suggestSendTime(recipient, activity, now), { at: new Date(2026, 11, 14, 10), days: 3 });
  const weekends = [event(5), event(6), event(-2)];
  assert.deepEqual(suggestSendTime(recipient, weekends, now), { at: new Date(2026, 11, 12, 10), days: 3 });
});
