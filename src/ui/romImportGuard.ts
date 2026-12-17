import { readAscii } from "../nds/binary";

export async function readRomFileGameCode(file: Blob): Promise<string> {
  const code = new Uint8Array(await file.slice(12, 16).arrayBuffer());
  return readAscii(code, 0, 4);
}

export function rejectBoundlessBlackRom(_gameCode: string, _cancel?: () => void): boolean {
  // Boundless Black 2 (IMWE) is now supported; no longer rejected.
  return false;
}
