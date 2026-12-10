import { useEffect, useId, useState } from "react";
import "./mail-appearance.css";

const themes = { light: "Light", dark: "Dark", system: "Match system" } as const;
const densities = { compact: "Compact", comfortable: "Comfortable", spacious: "Spacious" } as const;
type Appearance = { theme: keyof typeof themes; density: keyof typeof densities };
const defaults: Appearance = { theme: "light", density: "comfortable" };

function readPreference(key: string): Appearance {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    return {
      theme: Object.hasOwn(themes, saved?.theme) ? saved.theme : defaults.theme,
      density: Object.hasOwn(densities, saved?.density) ? saved.density : defaults.density,
    };
  } catch {
    return defaults;
  }
}

// Storage holds appearance choices only. Each signed-in staff member has a separate key.
export function useMailAppearance(owner?: string) {
  const key = owner ? "new-dawn:mail-appearance:" + owner.toLowerCase() : null;
  const [preference, setPreference] = useState(() => key ? readPreference(key) : defaults);
  const [darkSystem, setDarkSystem] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => setDarkSystem(system.matches);
    const onStorage = (event: StorageEvent) => {
      if (key && (event.key === key || event.key === null)) setPreference(readPreference(key));
    };
    system.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      system.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, [key]);
  function change(next: Partial<Appearance>) {
    const merged = { ...preference, ...next };
    setPreference(merged);
    try { if (key) localStorage.setItem(key, JSON.stringify(merged)); } catch { /* Keep the choice for this session. */ }
  }
  const resolved = preference.theme === "system" ? (darkSystem ? "dark" : "light") : preference.theme;
  return { ...preference, resolved, change };
}

export type MailAppearance = ReturnType<typeof useMailAppearance>;

export function AppearanceControls({ appearance }: { appearance: MailAppearance }) {
  const themeLabel = useId();
  const densityLabel = useId();
  return <section className="mail-appearance" aria-label="Mail appearance">
    <h2>Appearance</h2>
    <label><span id={themeLabel}>Mail theme</span>
      <select aria-labelledby={themeLabel} value={appearance.theme} onChange={e => appearance.change({ theme: e.target.value as Appearance["theme"] })}>
        {Object.entries(themes).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
    <label><span id={densityLabel}>Inbox density</span>
      <select aria-labelledby={densityLabel} value={appearance.density} onChange={e => appearance.change({ density: e.target.value as Appearance["density"] })}>
        {Object.entries(densities).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  </section>;
}
