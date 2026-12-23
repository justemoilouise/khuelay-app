import type { Fit, WornShade } from "./types.ts";

/** Saved on the person's device only, never sent to a server. */
export interface Profile {
  version: 1;
  worn: WornShade[];
}

const FITS: Record<Fit, true> = { great: true, light: true, dark: true, warm: true, cool: true };

export const emptyProfile = (): Profile => ({ version: 1, worn: [] });

/** Reads a saved or imported profile. Drops anything it doesn't recognise. Add upgrades here when the format changes. */
export function parseProfile(value: unknown): Profile {
  if (typeof value !== "object" || value === null) return emptyProfile();
  const { version, worn } = value as { version?: unknown; worn?: unknown };
  if (version !== 1 || !Array.isArray(worn)) return emptyProfile();
  return {
    version: 1,
    worn: worn.flatMap((item: unknown) => {
      const { shadeId, fit } = (item ?? {}) as { shadeId?: unknown; fit?: unknown };
      return typeof shadeId === "string" && typeof fit === "string" && Object.hasOwn(FITS, fit)
        ? [{ shadeId, fit: fit as Fit }]
        : [];
    }),
  };
}
