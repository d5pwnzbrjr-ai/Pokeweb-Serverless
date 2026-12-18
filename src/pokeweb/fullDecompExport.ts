import type { Folder } from "../nds/fnt";
import type { ProjectState } from "./projectStore";
import type { NarcName } from "./constants";
import { decodeRecord } from "./projectStore";
import { NintendoDSRom } from "../nds/rom";
import { decompileBw2ProjectScript } from "./bw2ScriptModel";
import { decompileMoveAnimationBytes } from "./moveAnimationModel";
import { decompressCode } from "../nds/codeCompression";
import { overlayRamAddress } from "./nativeRomData";

export type FullDecompExport = {
  version: number;
  rom: {
    name: string;
    idCode: string;
    size: number;
    baseRom: string;
    baseVersion: string;
  };
  arm9: {
    bytes: string; // base64
    compressed: boolean;
    ramAddress: number;
  };
  arm7: {
    bytes: string; // base64
    ramAddress: number;
    length: number;
  };
  overlays: Record<number, { bytes: string; ramAddress?: number; compressed?: boolean }>;
  fileAllocationTable: Array<{ id: number; start: number; end: number; length: number }>;
  filenameTable: Array<{ id: number; path: string }>;
  narcs: Record<string, NarcExport>;
  scripts: Record<number, { source: string; editable: boolean }>;
  moveAnimations: Record<number, string>;
  textBanks: Record<string, string[]>;
  storyTexts: Record<string, string[]>;
};

type NarcExport = {
  path: string;
  fileId: number;
  container: "narc" | "file";
  records: Record<number, { raw: Record<string, number>; readable: Record<string, number | string> }>;
  rawFiles: string[]; // base64
};

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function exportFullDecomp(project: ProjectState, rom: NintendoDSRom): FullDecompExport {
  const baseRom = project.session.baseRom;
  const baseVersion = project.session.baseVersion;

  // ARM9 and ARM7
  const arm9Compressed = project.arm9Compressed ?? false;
  const arm9Bytes = project.arm9.length > 0 ? new Uint8Array(project.arm9)
    : (arm9Compressed ? decompressCode(rom.arm9) : new Uint8Array(rom.arm9));
  const arm9RamAddress = readU32(rom.data, 0x28);

  const arm7RamAddress = readU32(rom.data, 0x34);

  // Overlays
  const overlays: Record<number, { bytes: string; ramAddress?: number; compressed?: boolean }> = {};
  const overlayTable = project.patches?.arm9OverlayTable ?? rom.arm9OverlayTable;
  for (let offset = 0; offset + 32 <= overlayTable.length; offset += 32) {
    const overlayId = readU32(overlayTable, offset);
    const fileId = readU32(overlayTable, offset + 24);
    const sizeFlags = readU32(overlayTable, offset + 28);
    const compressed = (sizeFlags & 1) !== 0;
    const overlayBytes = project.overlays[overlayId] ?? rom.files[fileId];
    const ramAddr = overlayRamAddress(overlayTable, overlayId);
    overlays[overlayId] = {
      bytes: toBase64(overlayBytes),
      ramAddress: ramAddr !== undefined ? ramAddr : undefined,
      compressed,
    };
  }

  // FAT and FNT
  const fatAt = readU32(rom.data, 0x48);
  const fatSize = readU32(rom.data, 0x4c);
  const fileAllocationTable: Array<{ id: number; start: number; end: number; length: number }> = [];
  const filenameTable: Array<{ id: number; path: string }> = [];
  for (let offset = fatAt; offset + 8 <= fatAt + fatSize; offset += 8) {
    const id = (offset - fatAt) / 8;
    const start = readU32(rom.data, offset);
    const end = readU32(rom.data, offset + 4);
    fileAllocationTable.push({ id, start, end, length: end - start });
  }
  const walkFolders = (folder: Folder, prefix: string): void => {
    const baseId = folder.firstId;
    for (let i = 0; i < folder.files.length; i += 1) {
      filenameTable.push({ id: baseId + i, path: `${prefix}${folder.files[i]}` });
    }
    for (const [name, child] of folder.folders) {
      walkFolders(child, `${prefix}${name}/`);
    }
  };
  walkFolders(rom.filenames, "");

  // NARC exports
  const narcs: Record<string, NarcExport> = {};
  for (const [name, store] of Object.entries(project.narcs)) {
    if (!store) continue;
    const records: Record<number, { raw: Record<string, number>; readable: Record<string, number | string> }> = {};
    for (const [id] of store.records) {
      try {
        const record = decodeRecord(project, name as NarcName, id);
        records[id] = { raw: record.raw ?? {}, readable: record.readable ?? {} };
      } catch {
        // Skip records that cannot be decoded
      }
    }
    narcs[name] = {
      path: store.sourcePath,
      fileId: store.fileId,
      container: store.container ?? "narc",
      records,
      rawFiles: store.rawFiles.map(toBase64),
    };
  }

  // Scripts
  const scripts: Record<number, { source: string; editable: boolean }> = {};
  const scriptsStore = project.narcs.scripts;
  if (scriptsStore) {
    for (let id = 0; id < scriptsStore.rawFiles.length; id += 1) {
      try {
        const decompiled = decompileBw2ProjectScript(project, id);
        scripts[id] = { source: decompiled.source, editable: decompiled.editable };
      } catch {
        // Skip scripts that cannot be decompiled
      }
    }
  }

  // Move animations
  const moveAnimations: Record<number, string> = {};
  const moveAnimStore = project.narcs.move_animations;
  if (moveAnimStore) {
    for (let id = 0; id < moveAnimStore.rawFiles.length; id += 1) {
      try {
        moveAnimations[id] = decompileMoveAnimationBytes(moveAnimStore.rawFiles[id]);
      } catch {
        // Skip animations that cannot be decompiled
      }
    }
  }

  // Text banks
  const textBanks: Record<string, string[]> = {};
  for (const [bank, entries] of Object.entries(project.texts.banks ?? {})) {
    if (entries) textBanks[bank] = entries as string[];
  }
  const storyTexts: Record<string, string[]> = {};
  for (const [bank, entries] of Object.entries(project.texts.storyTexts ?? {})) {
    if (entries) storyTexts[bank] = entries as unknown as string[];
  }

  return {
    version: 1,
    rom: {
      name: rom.name,
      idCode: rom.idCode,
      size: rom.data.length,
      baseRom,
      baseVersion,
    },
    arm9: {
      bytes: toBase64(arm9Bytes),
      compressed: arm9Compressed,
      ramAddress: arm9RamAddress,
    },
    arm7: {
      bytes: toBase64(new Uint8Array(rom.arm7)),
      ramAddress: arm7RamAddress,
      length: rom.arm7.length,
    },
    overlays,
    fileAllocationTable,
    filenameTable,
    narcs,
    scripts,
    moveAnimations,
    textBanks,
    storyTexts,
  };
}

function readU32(data: Uint8Array, offset: number): number {
  return (
    data[offset] |
    (data[offset + 1] << 8) |
    (data[offset + 2] << 16) |
    (data[offset + 3] << 24)
  );
}

export function downloadFullDecomp(exportData: FullDecompExport, fileName: string): void {
  const json = JSON.stringify(exportData, null, 2);
  const bytes = new TextEncoder().encode(json);
  const blob = new Blob([bytes], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${fileName.replace(/\.nds$/iu, "")}-full-decomp.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
