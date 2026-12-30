let trailerReady: Promise<void> | null = null;

function loadTrailer() {
  trailerReady ??= import("./trailer").then(({ initTrailer }) => {
    initTrailer();
  });
  return trailerReady;
}

export function bootTrailer() {
  const root = document.querySelector<HTMLElement>("[data-trailer]");
  const poster = root?.querySelector<HTMLButtonElement>("[data-trailer-poster]");
  if (!root || !poster) return;

  const start = () => {
    void loadTrailer();
  };

  poster.addEventListener(
    "click",
    (event) => {
      if (poster.dataset.trailerReady === "1") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void loadTrailer().then(() => {
        poster.dataset.trailerReady = "1";
        poster.click();
      });
    },
    true,
  );

  root.addEventListener("focusin", start, { once: true });
  root.addEventListener("pointerenter", start, { once: true });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: "240px" },
    );
    observer.observe(root);
  }
}
