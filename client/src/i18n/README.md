# Public site translations

The public site exists in English (`/process`) and six translations under a locale prefix
(`/es/process`, `/fr`, `/zh`, `/ja`, `/ko`, `/tr`). Every page in `LOCALIZED_PATHS`
(`locales.ts`) renders in every locale. The router mounts the same page components under
each prefix (`App.tsx`), and `LocaleProvider` supplies the active locale and sets `<html lang>`.

Chinese is Simplified (`zh-Hans`).

## Translating a page

The worked example is `pages/not-found.tsx` with `i18n/pages/not-found/`.

```
client/src/i18n/pages/<page>/
  en.ts      English copy: the source of truth and the type for every translation
  es.ts fr.ts zh.ts ja.ts ko.ts tr.ts
  index.ts   export type XCopy = typeof en; export const xCopy = defineCopy(en, { es: () => import("./es"), … })
  meta.ts    PageMetaSet: <title> + meta description for all seven locales
```

In the page:

```tsx
const t = useCopy(xCopy);   // English bundled; translations load on demand (Suspense)
usePageMeta(xMeta);         // title, description, og:/twitter: tags for the active locale
```

`useCopy` may be called from any component, including small sub-components in the same file.
Copy that has to be ready before anything renders (the header and footer) uses
`defineStaticCopy({ en, es, … })` instead.

### Copy files

- `en.ts` is a plain object with no `as const`, so translations type-check against its *shape*,
  not its literal strings. Each translation is `const es: XCopy = {…}; export default es;`,
  so a missing, extra or misspelt key fails `npm run check`.
- Only text goes in copy. Icons, images, hrefs, ids, numbers that drive logic, analytics event
  names, `data-testid`s and form values sent to the server stay in the component. Zip copy arrays
  with non-text data by index, or key them by a stable id.
- No JSX in copy (`.ts`, not `.tsx`). For a sentence with a link or emphasis inside it, split it
  into fields (`{ before, link, after }`). A language may leave `before` or `after` empty to
  reorder the sentence.
- Interpolation uses functions with the same signature in every locale:
  `stepsLeft: (n: number) => \`${n} steps left\``.
- Alt text, aria-labels, placeholders, button labels, toasts and client-side validation messages
  are copy too.

### Links

Inside a locale route, wouter `<Link href="/contact">` and `navigate("/contact")` resolve to
`/es/contact` automatically. So:

- Internal links are always `<Link href="/path">` and never hard-code a locale. Convert
  `<a href="/path">` to `<Link>`.
- For absolute URLs (`window.location`, share links) use `useLocalizePath()("/path")`.
- To link to another language, use `useLocaleSwitchHref()` from `components/language-switcher`.
  It returns `~`-prefixed hrefs, which wouter treats as absolute.

### Dates and numbers

Use `useFormatDate()` for dates. Dollar amounts stay in USD as written (`$225,000`).

### meta.ts

The `en` title and description must equal the page's entry in `server/page-shells.ts`, which the
server injects on first load, so client navigation and the server agree. The server reads the
translated entries for `/xx/…` paths.

## Translation style

- Formal register: Spanish *usted*, French *vous*, Japanese です・ます, Korean 합니다체,
  Turkish *siz*, Chinese 您.
- Do not translate New Dawn Franchising, New Dawn, E-2, FDD, USCIS, product names, people's
  names, addresses, phone numbers, emails, URLs or legal citations (16 CFR Part 436).
- Expand FDD on first use on a page, as the footer disclaimer does in each language. Reuse
  terminology from the existing footer translations in `components/site-shell.tsx`
  (`FOOTER_I18N`) so the site reads consistently.
- Legal pages (terms, privacy, legal notices) open with a convenience-translation notice in each
  non-English locale saying that the English version governs if the versions differ.
- Translations are first-pass machine translations. Have a native speaker review them before
  they are used in ads or outreach.
