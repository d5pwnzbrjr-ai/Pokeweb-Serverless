import type { ProjectState } from "./projectStore";

/**
 * Boundless Black 2 is a Black 2 hack with its own expanded data and code. Its archives are as large as
 * White2Upgrade's but keep retail record layouts, and Pokeweb's content installers don't know its code.
 */
export function isBoundlessBlack2(project: Pick<ProjectState, "romInfo">): boolean {
  return project.romInfo?.idCode === "IMWE";
}

export const BOUNDLESS_UNSUPPORTED = "Not available for Boundless Black 2: it already ships its own expanded content and code.";

// Icon positions in a/0/0/7, read from a numbered sheet of the ROM's own icons.
const FIRST_ADDED_SPECIES = 710;
const FIRST_ADDED_FORM = 1086;
const ADDED_SPECIES_ICON_SHIFT = 41;
/** Mega Diancie and the 17 Silvally forms. */
/** Last icon slot with data; sprite slots run one further. */
const LAST_OWN_SLOT_ID = 1433;
const MAPPED_FORMS = { first: 1502, last: 1519, shift: -113 };

/**
 * The icon of a Boundless personal record. `undefined` means the record keeps the retail position;
 * `null` means it's an added form whose icon position isn't known.
 */
export function boundlessIconId(personalId: number): number | null | undefined {
  if (personalId < FIRST_ADDED_SPECIES) return undefined;
  if (personalId < FIRST_ADDED_FORM) return personalId + ADDED_SPECIES_ICON_SHIFT;
  if (personalId >= MAPPED_FORMS.first && personalId <= MAPPED_FORMS.last) return personalId + MAPPED_FORMS.shift;
  // Forms 1222-1433 have their own icon and sprite slots (the ROM holds data there up to 1433).
  if (personalId <= LAST_OWN_SLOT_ID) return personalId;
  return null;
}
