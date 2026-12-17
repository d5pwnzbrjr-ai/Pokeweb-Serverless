import { describe, expect, it } from "vitest";
import { evolutionSlotCount, learnsetMoveLimit, usesWhite2UpgradePokemonData } from "../pokeweb/pokemonModel";
import type { ProjectState } from "../pokeweb/projectStore";

/** The shape of a Boundless project: more than 1000 personal files, 42-byte (7 slot) evolution records. */
function project(idCode: string): ProjectState {
  return {
    session: { baseRom: "BW2", baseVersion: "B2" },
    romInfo: { idCode },
    narcs: {
      personal: { fileCount: 1547, rawFiles: [] },
      evolutions: { rawFiles: [new Uint8Array(42)] },
    },
  } as unknown as ProjectState;
}

describe("Boundless Black 2 record layouts", () => {
  it("keeps retail evolution slots despite the large personal archive", () => {
    expect(usesWhite2UpgradePokemonData(project("IMWE"))).toBe(false);
    expect(evolutionSlotCount(project("IMWE"))).toBe(7);
  });

  it("reads every decoded learnset slot", () => {
    expect(learnsetMoveLimit(project("IMWE"))).toBe(32);
  });

  it("leaves other large ROMs as they were", () => {
    expect(evolutionSlotCount(project("IREO"))).toBe(8);
  });
});
