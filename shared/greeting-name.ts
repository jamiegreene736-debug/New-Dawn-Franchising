/** Use a neutral greeting when enrichment supplied an organization or placeholder. */
export function greetingName(name: string): { firstName: string; fullName: string } {
  const cleaned = name.trim().replace(/\s+/g, " ");
  const generic = /\b(new dawn|team|development|franchising|department|office|support|sales|info|contact|unknown|test|llc|llp|pllc|inc|corp|ltd|group|firm|law|legal|associates|partners|immigration)\b|[&@<>\d{}\[\]]/i;
  if (!cleaned || generic.test(cleaned)) return { firstName: "there", fullName: "there" };
  const fullName = cleaned.replace(/^(?:Mr\.?|Mrs\.?|Ms\.?|Dr\.?)\s+/i, "");
  return { firstName: fullName.split(/\s+/)[0], fullName };
}
