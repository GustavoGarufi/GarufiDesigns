import { bootTrailer } from "./boot-trailer";
import { initHomeUi } from "./home-ui";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function afterIdle(task: () => void) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => task(), { timeout: 1200 });
    return;
  }
  globalThis.setTimeout(task, 1);
}

initHomeUi();
bootTrailer();

afterIdle(() => {
  void import("./motion");
  void import("./string").then(({ initString }) => initString());
});

reduceMotion.addEventListener("change", () => {
  void import("./motion").then((mod) => mod.restartMotion());
  void import("./string").then(({ refreshString }) => refreshString());
});
