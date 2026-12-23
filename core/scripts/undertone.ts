import type { Undertone } from "../src/types.ts";

const WORDS: [Undertone, RegExp][] = [
  ["olive", /\bolive\b/g],
  ["neutral", /\bneutral\b/g],
  ["cool", /\b(cool|pink|rosy|rose|red)\b/g],
  ["warm", /\b(warm|golden|gold|yellow|peach|peachy)\b/g],
];

function lastTone(text: string): Undertone | null {
  let best: { tone: Undertone; at: number } | null = null;
  for (const [tone, pattern] of WORDS) {
    for (const match of text.matchAll(pattern)) {
      if (!best || match.index > best.at) best = { tone, at: match.index };
    }
  }
  return best?.tone ?? null;
}

const LETTERS: Record<string, Undertone> = { C: "cool", N: "neutral", W: "warm" };

/**
 * Works out a normalised undertone from the shop's wording, then the shade code.
 * Returns null rather than guessing.
 */
export function parseUndertone(brand: string, code: string | null, description: string): Undertone | null {
  const text = description.toLowerCase();
  // The word closest before "undertone" describes it best: "neutral beige with golden undertone" is warm.
  const beforeUndertone = /^(.*?)\bundertones?\b/s.exec(text)?.[1];
  const tone = lastTone(beforeUndertone ?? "") ?? lastTone(text);
  if (tone) return tone;
  if (!code) return null;
  // MAC's letters run the other way: NC suits warm (golden) skin and NW suits cool (pink) skin.
  if (brand === "MAC") return code.startsWith("NC") ? "warm" : code.startsWith("NW") ? "cool" : null;
  // Codes such as "1N1", "355N" and "N25", with a single undertone letter.
  const letter = /^(?:\d+(?:\.\d+)?([CNW])\d*|([CNW])\d+(?:\.\d+)?)$/.exec(code);
  return LETTERS[letter?.[1] ?? letter?.[2] ?? ""] ?? null;
}
