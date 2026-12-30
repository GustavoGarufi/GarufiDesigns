import { chromium } from "playwright";

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto("http://127.0.0.1:4322/work/scratch/", { waitUntil: "networkidle" });
const trailer = page.locator("[data-trailer]");
await trailer.scrollIntoViewIfNeeded();
await trailer.hover();
await page.locator("[data-trailer-poster]").click();
await page.waitForTimeout(2500);

const playing1 = await page.evaluate(() =>
  document.querySelector("[data-trailer]").classList.contains("is-playing"),
);
await page.keyboard.press("Space");
await page.waitForTimeout(600);
const playing2 = await page.evaluate(() =>
  document.querySelector("[data-trailer]").classList.contains("is-playing"),
);
await page.keyboard.press("Space");
await page.waitForTimeout(600);
const playing3 = await page.evaluate(() =>
  document.querySelector("[data-trailer]").classList.contains("is-playing"),
);

await trailer.hover();
await page.keyboard.press("f");
await page.waitForTimeout(400);
const fsPlayer = await page.evaluate(
  () => document.fullscreenElement === document.querySelector("[data-trailer]"),
);
if (fsPlayer) await page.keyboard.press("Escape");

await page.mouse.move(0, 0);
await page.locator("[data-scratch-shot]").first().hover();
await page.keyboard.press("f");
await page.waitForTimeout(400);
const galleryOpen = await page.evaluate(() => !document.querySelector("[data-scratch-gallery]").hidden);

console.log(
  JSON.stringify({
    spaceToggle: playing1 !== playing2 && playing2 !== playing3,
    playing1,
    playing2,
    playing3,
    fullscreenFromHoveredPlayer: fsPlayer,
    galleryOpenFromShotHover: galleryOpen,
  }),
);

await browser.close();