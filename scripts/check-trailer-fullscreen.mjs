import { chromium } from "playwright";

async function measure(page, label) {
  const metrics = await page.evaluate(async () => {
    const root = document.querySelector("[data-trailer]");
    const stage = root.querySelector(".trailer-stage");
    const controls = root.querySelector(".trailer-controls");
    const title = root.querySelector(".trailer-title");
    const sr = stage.getBoundingClientRect();
    const cr = controls.getBoundingClientRect();
    const tr = title.getBoundingClientRect();
    return {
      fullscreen: document.fullscreenElement === root,
      controlsPosition: getComputedStyle(controls).position,
      controlsBelowStage: cr.top >= sr.bottom - 1,
      titleBelowControls: tr.top >= cr.bottom - 1,
      titleInViewport: tr.bottom <= window.innerHeight + 1,
      stageBottom: sr.bottom,
      controlsTop: cr.top,
      titleTop: tr.top,
    };
  });
  console.log(label, JSON.stringify(metrics));
}

const browser = await chromium.launch({
  executablePath:
    "/Users/naturalbeef/Library/Caches/ms-playwright/chromium-1148/chrome-mac/Chromium.app/Contents/MacOS/Chromium",
});

for (const path of ["/", "/work/scratch/"]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`http://127.0.0.1:4322${path}`, { waitUntil: "networkidle" });
  await page.locator("[data-trailer]").scrollIntoViewIfNeeded();
  await page.locator("[data-trailer-poster]").click();
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const root = document.querySelector("[data-trailer]");
    return root.requestFullscreen();
  });
  await page.waitForTimeout(500);
  await measure(page, `desktop ${path}`);
  await page.keyboard.press("Escape");
  await page.close();
}

const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("http://127.0.0.1:4322/work/scratch/", { waitUntil: "networkidle" });
await page.locator("[data-trailer-poster]").click();
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelector("[data-trailer]").requestFullscreen());
await page.waitForTimeout(500);
await measure(page, "narrow /work/scratch/");

await browser.close();