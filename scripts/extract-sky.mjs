import fs from "node:fs";
import path from "node:path";

const sourceHtml = "f:\\taifile\\hustly-space.html";
const outDir = path.join(process.cwd(), "public", "images");
const outFile = path.join(outDir, "sky.jpg");

try {
  if (!fs.existsSync(sourceHtml)) {
    if (fs.existsSync(outFile)) {
      console.log("[extract-sky] Using existing public/images/sky.jpg");
    } else {
      console.warn(
        "[extract-sky] Source hustly-space.html not found; fallback sky.svg will be used."
      );
    }
    process.exit(0);
  }

  const html = fs.readFileSync(sourceHtml, "utf8");
  const match = html.match(
    /--sky:url\(data:image\/jpeg;base64,([A-Za-z0-9+/=]+)\)/
  );

  if (!match) {
    console.warn("[extract-sky] No embedded --sky JPEG found in source HTML.");
    process.exit(0);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const buffer = Buffer.from(match[1], "base64");
  fs.writeFileSync(outFile, buffer);
  console.log(
    `[extract-sky] Extracted original sky.jpg (${Math.round(buffer.length / 1024)} KB) -> public/images/sky.jpg`
  );
} catch (err) {
  console.warn("[extract-sky] Skipped extraction:", err instanceof Error ? err.message : err);
}
