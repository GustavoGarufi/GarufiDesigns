const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

type Shot = {
  src: string;
  alt: string;
  caption: string;
};

function shotsFromCloud(cloud: HTMLElement): { buttons: HTMLButtonElement[]; shots: Shot[] } {
  const buttons = [...cloud.querySelectorAll<HTMLButtonElement>("[data-scratch-shot]")];
  const shots = buttons.map((button) => ({
    src: button.dataset.src || "",
    alt: button.dataset.alt || "",
    caption: button.dataset.caption || "",
  }));
  return { buttons, shots };
}

export function initScratchGallery() {
  const cloud = document.querySelector<HTMLElement>("[data-scratch-cloud]");
  const gallery = document.querySelector<HTMLElement>("[data-scratch-gallery]");
  if (!cloud || !gallery) return;

  const { buttons, shots } = shotsFromCloud(cloud);
  const image = gallery.querySelector<HTMLImageElement>("[data-scratch-gallery-image]");
  const caption = gallery.querySelector<HTMLElement>("[data-scratch-gallery-caption]");
  const closeButton = gallery.querySelector<HTMLButtonElement>("[data-scratch-gallery-close]");
  const prevButton = gallery.querySelector<HTMLButtonElement>("[data-scratch-gallery-prev]");
  const nextButton = gallery.querySelector<HTMLButtonElement>("[data-scratch-gallery-next]");
  if (!buttons.length || !image || !caption || !closeButton || !prevButton || !nextButton) return;

  let hovered: HTMLButtonElement | null = null;
  let index = 0;
  let lastFocus: HTMLElement | null = null;

  const clearHover = () => {
    hovered = null;
    cloud.classList.remove("is-spread");
    buttons.forEach((button) => {
      button.classList.remove("is-hovered");
      button.style.removeProperty("--push-x");
      button.style.removeProperty("--push-y");
    });
  };

  const setHover = (button: HTMLButtonElement | null) => {
    if (reduceMotion.matches || !button) {
      clearHover();
      if (button) hovered = button;
      return;
    }
    if (hovered === button) return;

    hovered = button;
    cloud.classList.add("is-spread");
    buttons.forEach((item) => {
      item.style.setProperty("--push-x", "0px");
      item.style.setProperty("--push-y", "0px");
    });
    const hoverRect = button.getBoundingClientRect();
    const hx = hoverRect.left + hoverRect.width / 2;
    const hy = hoverRect.top + hoverRect.height / 2;
    const distance = 14;

    buttons.forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-hovered", active);
      if (active) return;
      const rect = item.getBoundingClientRect();
      const dx = rect.left + rect.width / 2 - hx;
      const dy = rect.top + rect.height / 2 - hy;
      const length = Math.hypot(dx, dy) || 1;
      item.style.setProperty("--push-x", `${(dx / length) * distance}px`);
      item.style.setProperty("--push-y", `${(dy / length) * distance}px`);
    });
  };

  const render = () => {
    const shot = shots[index];
    image.src = shot.src;
    image.alt = shot.alt;
    caption.textContent = shot.caption;
  };

  const openGallery = (nextIndex: number, trigger?: HTMLElement | null) => {
    index = (nextIndex + shots.length) % shots.length;
    lastFocus = trigger ?? hovered ?? buttons[index];
    clearHover();
    render();
    gallery.hidden = false;
    document.documentElement.classList.add("scratch-gallery-open");
    closeButton.focus();
  };

  const closeGallery = () => {
    if (gallery.hidden) return;
    gallery.hidden = true;
    document.documentElement.classList.remove("scratch-gallery-open");
    lastFocus?.focus();
  };

  const move = (delta: number) => {
    index = (index + delta + shots.length) % shots.length;
    render();
  };

  cloud.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !gallery.hidden) return;
    const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-scratch-shot]") : null;
    if (target) {
      setHover(target);
      return;
    }
    if (!hovered) return;
    const rect = hovered.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) clearHover();
  });

  cloud.addEventListener("pointerleave", () => {
    if (!gallery.hidden) return;
    clearHover();
  });

  buttons.forEach((button, buttonIndex) => {
    button.addEventListener("focus", () => setHover(button));
    button.addEventListener("blur", () => {
      if (!cloud.contains(document.activeElement)) clearHover();
    });
    button.addEventListener("click", () => openGallery(buttonIndex, button));
  });

  closeButton.addEventListener("click", closeGallery);
  prevButton.addEventListener("click", () => move(-1));
  nextButton.addEventListener("click", () => move(1));
  gallery.addEventListener("click", (event) => {
    if (event.target === gallery) closeGallery();
  });

  document.addEventListener("keydown", (event) => {
    if (!gallery.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeGallery();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        move(1);
      }
      return;
    }

    if (event.key !== "f" && event.key !== "F") return;
    const trailer = document.querySelector<HTMLElement>("[data-trailer]");
    if (
      trailer &&
      (document.fullscreenElement === trailer ||
        trailer.matches(":hover") ||
        trailer.contains(document.activeElement))
    ) {
      return;
    }
    const focused = document.activeElement instanceof Element
      ? document.activeElement.closest<HTMLButtonElement>("[data-scratch-shot]")
      : null;
    const target = hovered ?? focused;
    if (!target) return;
    event.preventDefault();
    openGallery(buttons.indexOf(target), target);
  });

  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) clearHover();
  });
}
