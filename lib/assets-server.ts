import fs from "fs";
import path from "path";

const EXPECTED_3D_ASSETS = [
  "laptop",
  "code-blocks",
  "pen-tool",
  "chart-cube",
  "shield",
  "certificate",
  "thumbs-up",
] as const;

export type Asset3DName = (typeof EXPECTED_3D_ASSETS)[number];

export function getAvailable3dAssets(): string[] {
  try {
    const dir = path.join(process.cwd(), "public", "3d");
    if (!fs.existsSync(dir)) return [];
    return EXPECTED_3D_ASSETS.filter((name) =>
      fs.existsSync(path.join(dir, `${name}.png`))
    );
  } catch {
    return [];
  }
}
