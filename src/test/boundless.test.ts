import { describe, expect, it } from "vitest";
import { evolutionSlotCount, learnsetMoveLimit, usesWhite2UpgradePokemonData } from "../pokeweb/pokemonModel";
import { canAddPokemonForm, getPokemonFormDeletionAvailability } from "../pokeweb/pokemonFormModel";
import { resolvePokemonIconAddress, resolvePokemonSpriteId } from "../pokeweb/pokemonSpriteModel";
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

describe("Boundless Black 2 sprites", () => {
  const spriteProject = (idCode: string) => ({
    session: { baseRom: "BW2", baseVersion: "B2" },
    romInfo: { idCode },
    narcs: { personal: { fileCount: 1547, rawFiles: [] } },
  }) as unknown as ProjectState;

  it("does not remap species to White2Upgrade sprite positions", () => {
    expect([649, 722, 810, 1023].map((id) => resolvePokemonSpriteId(spriteProject("IMWE"), id))).toEqual([649, 722, 810, 1023]);
    expect(resolvePokemonSpriteId(spriteProject("IREO"), 810)).toBe(1200);
  });
});

describe("Boundless Black 2 icons", () => {
  const iconProject = {
    session: { baseRom: "BW2", baseVersion: "B2" },
    romInfo: { idCode: "IMWE" },
    narcs: { personal: { fileCount: 1547, rawFiles: [] } },
  } as unknown as ProjectState;
  const icon = (id: number) => resolvePokemonIconAddress(iconProject, id, 0, id).archiveSpriteId;

  it("finds the icons seen on the ROM's icon sheet", () => {
    expect([1, 649, 970, 1013, 1019, 1085].map(icon)).toEqual([1, 649, 1011, 1054, 1060, 1126]);
    expect([1502, 1503, 1519].map(icon)).toEqual([1389, 1390, 1406]);
    expect([1222, 1255, 1433].map(icon)).toEqual([1222, 1255, 1433]);
  });
});

describe("Boundless Black 2 large sprites", () => {
  const p = {
    session: { baseRom: "BW2", baseVersion: "B2" },
    romInfo: { idCode: "IMWE" },
    narcs: { personal: { fileCount: 1547, rawFiles: [] } },
  } as unknown as ProjectState;
  it("uses the species' own number, and the base species for forms", () => {
    expect([1, 37, 759, 970, 1013].map((id) => resolvePokemonSpriteId(p, id))).toEqual([1, 37, 759, 970, 1013]);
    expect(resolvePokemonSpriteId(p, 37, 1)).toBe(37);
  });
});

describe("Boundless Black 2 forms", () => {
  it("reports that forms can't be deleted instead of throwing, so form pages still open", () => {
    const p = { session: { baseRom: "BW2" }, romInfo: { idCode: "IMWE" }, narcs: {} } as unknown as ProjectState;
    expect(getPokemonFormDeletionAvailability(p, 1503).deletable).toBe(false);
    expect(canAddPokemonForm(p)).toBe(false);
  });
});
