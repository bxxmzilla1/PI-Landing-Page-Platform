export const US_STATES = [
  ["Alabama", "AL"], ["Alaska", "AK"], ["Arizona", "AZ"], ["Arkansas", "AR"], ["California", "CA"],
  ["Colorado", "CO"], ["Connecticut", "CT"], ["Delaware", "DE"], ["Florida", "FL"], ["Georgia", "GA"],
  ["Hawaii", "HI"], ["Idaho", "ID"], ["Illinois", "IL"], ["Indiana", "IN"], ["Iowa", "IA"],
  ["Kansas", "KS"], ["Kentucky", "KY"], ["Louisiana", "LA"], ["Maine", "ME"], ["Maryland", "MD"],
  ["Massachusetts", "MA"], ["Michigan", "MI"], ["Minnesota", "MN"], ["Mississippi", "MS"], ["Missouri", "MO"],
  ["Montana", "MT"], ["Nebraska", "NE"], ["Nevada", "NV"], ["New Hampshire", "NH"], ["New Jersey", "NJ"],
  ["New Mexico", "NM"], ["New York", "NY"], ["North Carolina", "NC"], ["North Dakota", "ND"], ["Ohio", "OH"],
  ["Oklahoma", "OK"], ["Oregon", "OR"], ["Pennsylvania", "PA"], ["Rhode Island", "RI"], ["South Carolina", "SC"],
  ["South Dakota", "SD"], ["Tennessee", "TN"], ["Texas", "TX"], ["Utah", "UT"], ["Vermont", "VT"],
  ["Virginia", "VA"], ["Washington", "WA"], ["West Virginia", "WV"], ["Wisconsin", "WI"], ["Wyoming", "WY"],
] as const;

export const STATE_NAMES: string[] = US_STATES.map(([n]) => n);

export function stateNameFromCode(code: string | null | undefined): string | null {
  if (!code) return null;
  const c = code.toUpperCase();
  return US_STATES.find(([, k]) => k === c)?.[0] ?? null;
}

export function stateCodeFromName(name: string | null | undefined): string | null {
  if (!name) return null;
  const n = name.trim().toLowerCase();
  return US_STATES.find(([s]) => s.toLowerCase() === n)?.[1] ?? null;
}

export function isStateName(name: string): boolean {
  return STATE_NAMES.includes(name);
}

/** Prefix matches first, then substring matches, max 3. */
export function searchStates(query: string, max = 3): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const starts = STATE_NAMES.filter((n) => n.toLowerCase().startsWith(q));
  const contains = STATE_NAMES.filter((n) => n.toLowerCase().indexOf(q) > 0);
  return [...starts, ...contains].slice(0, max);
}
