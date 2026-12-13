import "server-only";
import type { Prisma } from "@prisma/client";
import { isStateName } from "./states";

export type LeadFilters = {
  status: "all" | "qualified" | "disqualified";
  range: "today" | "7d" | "30d" | "all";
  state: string;
};

type Params = Record<string, string | string[] | undefined>;

export function parseLeadFilters(sp: Params): LeadFilters {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) ?? "";
  const status = one("status");
  const range = one("range");
  const state = one("state");
  return {
    status: status === "qualified" || status === "disqualified" ? status : "all",
    range: range === "today" || range === "7d" || range === "30d" ? range : "all",
    state: isStateName(state) ? state : "",
  };
}

export function leadWhere(f: LeadFilters): Prisma.LeadWhereInput {
  let from: Date | undefined;
  if (f.range === "today") {
    from = new Date();
    from.setHours(0, 0, 0, 0);
  } else if (f.range === "7d") from = new Date(Date.now() - 7 * 864e5);
  else if (f.range === "30d") from = new Date(Date.now() - 30 * 864e5);

  return {
    ...(f.status !== "all" ? { status: f.status } : {}),
    ...(from ? { createdAt: { gte: from } } : {}),
    ...(f.state ? { state: f.state } : {}),
  };
}
