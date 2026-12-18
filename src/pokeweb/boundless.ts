import type { ProjectState } from "./projectStore";

/**
 * Boundless Black 2 is a Black 2 hack with its own expanded data and code. Its archives are as large as
 * White2Upgrade's but keep retail record layouts, and Pokeweb's content installers don't know its code.
 */
export function isBoundlessBlack2(project: Pick<ProjectState, "romInfo">): boolean {
  return project.romInfo?.idCode === "IMWE";
}

export const BOUNDLESS_UNSUPPORTED = "Not available for Boundless Black 2: it already ships its own expanded content and code.";
