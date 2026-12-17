import { afterEach, describe, expect, it, vi } from "vitest";
import { rejectBoundlessBlackRom } from "../ui/romImportGuard";

function romHeader(gameCode: string): Uint8Array<ArrayBuffer> {
  const header = new Uint8Array(16);
  header.set(new TextEncoder().encode(gameCode), 12);
  return header;
}

describe("ROM import guard", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("no longer rejects the Boundless Black 2 game code", () => {
    const cancel = vi.fn();
    expect(rejectBoundlessBlackRom("IMWE", cancel)).toBe(false);
    expect(cancel).not.toHaveBeenCalled();
  });

  it.each(["IRBO", "IRAO", "IREO", "IRDO"])("allows the retail game code %s", (gameCode) => {
    const cancel = vi.fn();
    expect(rejectBoundlessBlackRom(gameCode, cancel)).toBe(false);
    expect(cancel).not.toHaveBeenCalled();
  });
});
