import { deltaE, hexToLab, type Lab } from "./colour.ts";
import type { Catalogue } from "./shades.ts";
import type { Fit, PairTotals, ProductType, Shade, WornShade } from "./types.ts";

/** Ratings a pair needs before we show a percentage. Low on purpose: raise it as ratings come in. */
export const MIN_RATINGS = 3;

/**
 * "rated": enough people compared the two shades.
 * "same-code": same brand and same shade code in another product.
 * "estimate": swatch colour only, which is unreliable.
 */
export type Evidence =
  | { kind: "rated"; matched: number; total: number }
  | { kind: "same-code"; code: string }
  | { kind: "estimate" };

export interface Match {
  shade: Shade;
  evidence: Evidence;
  /** Average swatch difference (CIEDE2000) from the shades worn. Lower is closer. */
  distance: number;
}

export interface MatchRequest {
  worn: WornShade[];
  /** Match within one product. Without it, each product appears at most once. */
  productId?: string;
  type?: ProductType;
  totals?: PairTotals[];
  limit?: number;
}

// How far to move the target when a shade was slightly off. Starting guesses, to tune with real ratings.
const ADJUST: Record<Fit, Partial<Lab>> = {
  great: {},
  light: { L: -4 },
  dark: { L: 4 },
  warm: { b: -4 },
  cool: { b: 4 },
};
// A shade that was slightly off says less about someone than one that suited them.
const WEIGHT: Record<Fit, number> = { great: 1, light: 0.5, dark: 0.5, warm: 0.5, cool: 0.5 };

const KIND_ORDER: Record<Evidence["kind"], number> = { rated: 0, "same-code": 1, estimate: 2 };

/** Lower end of the 95% Wilson interval, so 2 out of 2 doesn't beat 40 out of 50. */
export function confidentShare(matched: number, total: number): number {
  if (total === 0) return 0;
  const z = 1.96;
  const p = matched / total;
  const spread = z * Math.sqrt((p * (1 - p)) / total + z ** 2 / (4 * total ** 2));
  return Math.max(0, (p + z ** 2 / (2 * total) - spread) / (1 + z ** 2 / total));
}

/** Ranks shades by evidence: people's ratings, then shade codes, then swatch colour. */
export function findMatches(catalogue: Catalogue, request: MatchRequest): Match[] {
  const { productId, type, totals = [], limit = 5 } = request;

  const worn = request.worn.flatMap(({ shadeId, fit }) => {
    const shade = catalogue.shadeById.get(shadeId);
    if (!shade) return [];
    const lab = hexToLab(shade.hex);
    const adjust = ADJUST[fit];
    const target: Lab = { L: lab.L + (adjust.L ?? 0), a: lab.a + (adjust.a ?? 0), b: lab.b + (adjust.b ?? 0) };
    return [{ shade, fit, target, weight: WEIGHT[fit] }];
  });
  if (worn.length === 0) return [];

  const wornIds = new Set(worn.map((w) => w.shade.id));
  const wornProducts = new Set(worn.map((w) => w.shade.product.id));
  // Only shades that suited someone say anything about which other shades match.
  const suited = new Map(worn.filter((w) => w.fit === "great").map((w) => [w.shade.id, w.shade]));
  const totalWeight = worn.reduce((sum, w) => sum + w.weight, 0);

  const ratings = new Map<string, { matched: number; total: number }>();
  for (const t of totals) {
    if (!suited.has(t.from)) continue;
    const sum = ratings.get(t.to) ?? { matched: 0, total: 0 };
    sum.matched += t.matched;
    sum.total += t.matched + t.tooLight + t.tooDark + t.tooWarm + t.tooCool;
    ratings.set(t.to, sum);
  }

  const matches: Match[] = [];
  for (const shade of catalogue.shades) {
    if (wornIds.has(shade.id)) continue;
    if (productId ? shade.product.id !== productId : wornProducts.has(shade.product.id)) continue;
    if (type && shade.product.type !== type) continue;

    const rating = ratings.get(shade.id);
    let evidence: Evidence = { kind: "estimate" };
    if (rating && rating.total >= MIN_RATINGS) {
      // Most people said this one is wrong for them, so don't suggest it.
      if (rating.matched / rating.total < 0.5) continue;
      evidence = { kind: "rated", ...rating };
    } else if (shade.code && sharesCode(shade, suited.values())) {
      evidence = { kind: "same-code", code: shade.code };
    }

    const lab = hexToLab(shade.hex);
    const distance = worn.reduce((sum, w) => sum + w.weight * deltaE(w.target, lab), 0) / totalWeight;
    matches.push({ shade, evidence, distance });
  }

  matches.sort(compareMatches);
  if (productId) return matches.slice(0, limit);

  const seen = new Set<string>();
  return matches
    .filter(({ shade }) => !seen.has(shade.product.id) && seen.add(shade.product.id))
    .slice(0, limit);
}

function sharesCode(shade: Shade, others: Iterable<Shade>): boolean {
  for (const other of others) {
    if (
      other.code?.toUpperCase() === shade.code?.toUpperCase() &&
      other.product.brand === shade.product.brand &&
      other.product.id !== shade.product.id
    ) {
      return true;
    }
  }
  return false;
}

function compareMatches(a: Match, b: Match): number {
  const byKind = KIND_ORDER[a.evidence.kind] - KIND_ORDER[b.evidence.kind];
  if (byKind) return byKind;
  if (a.evidence.kind === "rated" && b.evidence.kind === "rated") {
    const byShare =
      confidentShare(b.evidence.matched, b.evidence.total) - confidentShare(a.evidence.matched, a.evidence.total);
    if (byShare) return byShare;
  }
  return a.distance - b.distance || (a.shade.id < b.shade.id ? -1 : 1);
}
