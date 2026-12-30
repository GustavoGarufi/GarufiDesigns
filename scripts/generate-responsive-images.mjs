import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve("public");
const sources = [
  "portrait/gustavo.jpg",
  "scratch/hand-tracking.jpg",
  "scratch/jump-shot.jpg",
  "scratch/level-editing.jpg",
  "scratch/logo.jpg",
  "scratch/roguelike.jpg",
  "scratch/table-shapes.jpg",
  "xr-radar/account-graph.jpg",
  "xr-radar/account.jpg",
  "xr-radar/analytics.jpg",
  "xr-radar/compare.jpg",
  "xr-radar/contribute.jpg",
  "xr-radar/emerging.jpg",
  "xr-radar/library.jpg",
  "xr-radar/overview.jpg",
  "xr-radar/project.jpg",
];

const widthsFor = (width) => {
  if (width <= 640) return [270, 400, width].filter((value, index, all) => all.indexOf(value) === index && value <= width);
  return [480, 800, 1200].filter((value) => value < width);
};

for (const relative of sources) {
  const input = path.join(root, relative);
  const image = sharp(input);
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const dir = path.dirname(input);
  const base = path.basename(relative, ".jpg");
  await mkdir(dir, { recursive: true });

  for (const target of widthsFor(width)) {
    const resized = sharp(input).resize({ width: target, withoutEnlargement: true });
    await resized.clone().webp({ quality: 68 }).toFile(path.join(dir, `${base}-${target}.webp`));
    await resized.clone().jpeg({ quality: 72, mozjpeg: true }).toFile(path.join(dir, `${base}-${target}.jpg`));
  }
}

const written = [];
for (const relative of sources) {
  const dir = path.join(root, path.dirname(relative));
  const base = path.basename(relative, ".jpg");
  const files = (await readdir(dir)).filter((name) => name.startsWith(`${base}-`));
  written.push(...files.map((name) => path.join(path.dirname(relative), name)));
}
console.log(written.sort().join("\n"));
