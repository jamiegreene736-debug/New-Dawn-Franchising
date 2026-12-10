import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
  LOCALIZED_PATHS,
  TRANSLATED_LOCALES,
  isLocalizedPath,
  localizePath,
  splitLocale,
  switchLocalePath,
} from "../client/src/i18n/locales";
import { injectShell } from "../server/inject-shell";

const ROOT = path.resolve(import.meta.dirname, "..");

test("locale paths split, localize and switch", () => {
  assert.deepEqual(splitLocale("/es/process"), { locale: "es", path: "/process" });
  assert.deepEqual(splitLocale("/zh"), { locale: "zh", path: "/" });
  assert.deepEqual(splitLocale("/process"), { locale: "en", path: "/process" });
  // Paths that merely start with a locale code are not localized.
  assert.deepEqual(splitLocale("/estimate"), { locale: "en", path: "/estimate" });
  assert.deepEqual(splitLocale("/en/process"), { locale: "en", path: "/en/process" });

  assert.equal(localizePath("/", "fr"), "/fr");
  assert.equal(localizePath("/process", "ja"), "/ja/process");
  assert.equal(localizePath("/process", "en"), "/process");

  // Same page in the other language…
  assert.equal(switchLocalePath("/process", "ko"), "/ko/process");
  assert.equal(switchLocalePath("/ko/process", "en"), "/process");
  assert.equal(switchLocalePath("/es/blog/some-post", "tr"), "/tr/blog/some-post");
  assert.equal(switchLocalePath("/fr/", "es"), "/es");
  // …or that language's home page for English-only pages.
  assert.equal(switchLocalePath("/brokers", "es"), "/es");
  assert.equal(switchLocalePath("/crm/contacts", "zh"), "/zh");

  assert.ok(isLocalizedPath("/blog/a-post"));
  assert.ok(!isLocalizedPath("/brokers"));
});

test("every localized path is routed in every locale and only those", () => {
  const app = readFileSync(path.join(ROOT, "client/src/App.tsx"), "utf8");
  const block = app.slice(app.indexOf("const localizedRoutes = ["), app.indexOf("];", app.indexOf("const localizedRoutes = [")));
  const routed = [...block.matchAll(/ path="([^"]+)"/g)].map((m) => m[1]).filter((p) => !p.includes(":"));
  assert.deepEqual([...routed].sort(), [...LOCALIZED_PATHS].sort());
});

/** Every string leaf in a copy object, with its key path. */
function leaves(value: unknown, at = ""): [string, string][] {
  if (typeof value === "string") return [[at, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${at}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => leaves(v, at ? `${at}.${k}` : k));
  }
  return [];
}

// A real English sentence left in a translation: three or more Latin words, at
// least one of them lowercase (so names like "New Dawn Franchising" and acronyms pass).
const looksLikeEnglishSentence = (s: string) => /\b[a-z]{3,}\b/.test(s) && (s.match(/[A-Za-z]{2,}/g) ?? []).length >= 3;

test("every localized page has all seven translations, none left in English", async () => {
  const listDirs = (parent: string) =>
    existsSync(path.join(ROOT, parent)) ? readdirSync(path.join(ROOT, parent)).map((p) => `${parent}/${p}`) : [];
  const copyDirs = [
    ...listDirs("client/src/i18n/pages"),
    ...listDirs("client/src/i18n/components"),
    "client/src/i18n/shell",
  ].filter((dir) => existsSync(path.join(ROOT, dir, "en.ts")));
  assert.ok(copyDirs.length >= 20, `expected the page copy directories, found ${copyDirs.length}`);

  const problems: string[] = [];
  for (const dir of copyDirs) {
    const en = (await import(path.join(ROOT, dir, "en.ts"))).default;
    const english = new Map(leaves(en));
    for (const code of TRANSLATED_LOCALES) {
      const file = path.join(ROOT, dir, `${code}.ts`);
      if (!existsSync(file)) {
        problems.push(`${dir}: missing ${code}.ts`);
        continue;
      }
      const translated = (await import(file)).default;
      const untranslated = leaves(translated).filter(
        ([key, text]) => english.get(key) === text && looksLikeEnglishSentence(text),
      );
      // A stray product name or quoted English term is fine; whole passages are not.
      if (untranslated.length > 2) {
        problems.push(`${dir}/${code}.ts: ${untranslated.length} strings still in English, e.g. ${untranslated[0][0]}`);
      }
    }
  }
  assert.deepEqual(problems, []);
});

test("translated pages get their language's title, lang, canonical and hreflang", async () => {
  const template =
    '<!DOCTYPE html><html lang="en"><head><title>x</title><meta name="description" content="x" /></head><body><div id="root"></div></body></html>';

  const fr = await injectShell(template, "/fr/process/");
  assert.match(fr, /<html lang="fr"/);
  assert.match(fr, /<link rel="canonical" href="https:\/\/www\.newdawnfranchising\.com\/fr\/process" \/>/);
  assert.doesNotMatch(fr, /<title>x<\/title>/);
  for (const code of TRANSLATED_LOCALES) {
    assert.match(fr, new RegExp(`hreflang="[^"]+" href="https://www\\.newdawnfranchising\\.com/${code}/process"`));
  }
  assert.match(fr, /hreflang="x-default" href="https:\/\/www\.newdawnfranchising\.com\/process"/);

  const en = await injectShell(template, "/process");
  assert.match(en, /<html lang="en"/);
  const enTitle = en.match(/<title>([^<]*)<\/title>/)![1];
  const frTitle = fr.match(/<title>([^<]*)<\/title>/)![1];
  assert.notEqual(frTitle, enTitle, "French title should be translated");

  const zh = await injectShell(template, "/zh");
  assert.match(zh, /<html lang="zh-Hans"/);
  assert.match(zh, /<link rel="canonical" href="https:\/\/www\.newdawnfranchising\.com\/zh" \/>/);

  // English-only pages get no alternates.
  const brokers = await injectShell(template, "/brokers");
  assert.doesNotMatch(brokers, /hreflang=/);
  assert.doesNotMatch(brokers, /noindex/);
  assert.doesNotMatch(fr, /noindex/);

  // A language prefix on an English-only page renders a translated "not found": no index.
  const esBrokers = await injectShell(template, "/es/brokers");
  assert.match(esBrokers, /<meta name="robots" content="noindex" \/>/);
  assert.doesNotMatch(esBrokers, /hreflang=/);
});
