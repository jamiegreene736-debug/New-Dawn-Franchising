// Display names for the country <select> on /contact and /request-fdd, keyed by the
// English value the form sends to /api/leads. The keys are the server values: never
// rename them. Translations change only the right-hand side.
const en = {
  Mexico: "Mexico",
  Canada: "Canada",
  Colombia: "Colombia",
  Argentina: "Argentina",
  Brazil: "Brazil",
  Chile: "Chile",
  Peru: "Peru",
  Venezuela: "Venezuela",
  Spain: "Spain",
  Germany: "Germany",
  France: "France",
  "United Kingdom": "United Kingdom",
  Italy: "Italy",
  Portugal: "Portugal",
  Netherlands: "Netherlands",
  Belgium: "Belgium",
  Turkey: "Turkey",
  "South Korea": "South Korea",
  Japan: "Japan",
  China: "China",
  India: "India",
  Pakistan: "Pakistan",
  Australia: "Australia",
  "New Zealand": "New Zealand",
  "South Africa": "South Africa",
  Nigeria: "Nigeria",
  Kenya: "Kenya",
  UAE: "UAE",
  "Saudi Arabia": "Saudi Arabia",
  Israel: "Israel",
  Other: "Other",
};

export type CountryNames = typeof en;
/** A country value as the server receives it. */
export type CountryValue = keyof CountryNames;

export default en;
