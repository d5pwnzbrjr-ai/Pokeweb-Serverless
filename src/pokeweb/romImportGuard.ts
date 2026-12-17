export function assertRomImportAllowed(gameCode: string): void {
  // Boundless Black 2 (IMWE) is a Black 2-based ROM hack and is now supported.
  // Its native DS sections use the same layout as retail Black 2; the header's
  // ARM9 offset field is obfuscated and is handled by NintendoDSRom.
}
