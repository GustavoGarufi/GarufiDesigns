const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let collageSpreadCleanup: (() => void) | null = null;
let previewFloatCleanup: (() => void) | null = null;

function cardTitle(layer: HTMLElement) {
  if (layer.dataset.card === "portrait") return "Gustavo Garufi";
  if (layer.dataset.card === "interface") return "Engineering stack";
  return (
    layer.querySelector(".hero-caption, .scratch-caption")?.textContent?.trim() ||
    layer.getAttribute("aria-label") ||
    "Preview"
  );
}

function previewBox(layer: HTMLElement) {
  const pad = window.innerWidth < 700 ? 16 : 36;
  const maxW = window.innerWidth - pad * 2;
  const maxH = window.innerHeight - pad * 2;
  const image = layer.querySelector("img");
  let ratio = 3 / 2;
  if (layer.dataset.card === "portrait") ratio = 4 / 5;
  if (layer.dataset.card === "interface") ratio = 0.82;
  if (image?.naturalWidth && image.naturalHeight) {
    ratio = image.naturalWidth / image.naturalHeight;
  }

  let width = Math.min(maxW, layer.dataset.card === "portrait" ? 26 * 16 : 52 * 16);
  if (layer.dataset.card === "interface") width = Math.min(maxW, 22 * 16);
  let height = width / ratio;
  if (layer.dataset.card === "interface") height = Math.min(maxH, 18 * 16);
  if (height > maxH) {
    height = maxH;
    width = height * ratio;
  }
  if (width > maxW) {
    width = maxW;
    height = width / ratio;
  }

  return {
    left: (window.innerWidth - width) / 2,
    top: (window.innerHeight - height) / 2,
    width,
    height,
  };
}

function applyBox(card: HTMLElement, box: { left: number; top: number; width: number; height: number }) {
  card.style.left = `${box.left}px`;
  card.style.top = `${box.top}px`;
  card.style.width = `${box.width}px`;
  card.style.height = `${box.height}px`;
}

function useFullImage(root: HTMLElement) {
  root.querySelectorAll("picture").forEach((picture) => {
    picture.querySelectorAll("source").forEach((source) => source.remove());
  });
  root.querySelectorAll("img").forEach((image) => {
    const full = image.dataset.full;
    if (!full) return;
    image.removeAttribute("srcset");
    image.removeAttribute("sizes");
    image.src = full;
  });
}

export function initHeroCollageSpread() {
  collageSpreadCleanup?.();
  collageSpreadCleanup = null;

  const collage = document.querySelector<HTMLElement>(".hero-collage");
  if (!collage) return;

  const layers = [...collage.querySelectorAll<HTMLElement>(".hero-layer")];
  if (!layers.length) return;

  let focused: HTMLElement | null = null;
  let restRect: DOMRect | null = null;

  const clearFocus = () => {
    focused = null;
    restRect = null;
    collage.classList.remove("is-spread");
    collage.removeAttribute("data-focus");
    layers.forEach((layer) => layer.classList.remove("is-hovered"));
  };

  const setFocus = (layer: HTMLElement | null) => {
    if (reduceMotion.matches) {
      clearFocus();
      return;
    }
    if (!layer) {
      clearFocus();
      return;
    }
    if (focused === layer) return;

    focused = layer;
    restRect = layer.getBoundingClientRect();
    collage.classList.add("is-spread");
    collage.dataset.focus = layer.dataset.card ?? "";
    layers.forEach((item) => item.classList.toggle("is-hovered", item === layer));
  };

  const layerAtPoint = (x: number, y: number) => {
    const hit = document.elementsFromPoint(x, y).find((node) => {
      return node instanceof Element && collage.contains(node) && node.closest(".hero-layer");
    });
    return hit instanceof Element ? hit.closest<HTMLElement>(".hero-layer") : null;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    if (focused && restRect) {
      const pad = 18;
      const insideRest =
        event.clientX >= restRect.left - pad &&
        event.clientX <= restRect.right + pad &&
        event.clientY >= restRect.top - pad &&
        event.clientY <= restRect.bottom + pad;
      if (insideRest) return;
    }
    setFocus(layerAtPoint(event.clientX, event.clientY));
  };

  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    clearFocus();
  };

  const onFocusIn = (event: FocusEvent) => {
    const layer = event.target instanceof Element ? event.target.closest<HTMLElement>(".hero-layer") : null;
    if (layer && collage.contains(layer)) setFocus(layer);
  };

  const onFocusOut = (event: FocusEvent) => {
    const next = event.relatedTarget;
    if (next instanceof Node && collage.contains(next)) return;
    clearFocus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") clearFocus();
  };

  collage.addEventListener("pointermove", onPointerMove);
  collage.addEventListener("pointerleave", onPointerLeave);
  collage.addEventListener("focusin", onFocusIn);
  collage.addEventListener("focusout", onFocusOut);
  collage.addEventListener("keydown", onKeyDown);

  collageSpreadCleanup = () => {
    collage.removeEventListener("pointermove", onPointerMove);
    collage.removeEventListener("pointerleave", onPointerLeave);
    collage.removeEventListener("focusin", onFocusIn);
    collage.removeEventListener("focusout", onFocusOut);
    collage.removeEventListener("keydown", onKeyDown);
    clearFocus();
  };
}

export function initPreviewFloat() {
  previewFloatCleanup?.();
  previewFloatCleanup = null;

  const overlay = document.querySelector<HTMLElement>(".preview-float");
  const card = overlay?.querySelector<HTMLElement>(".preview-float-card");
  const title = overlay?.querySelector<HTMLElement>(".preview-float-title");
  const body = overlay?.querySelector<HTMLElement>(".preview-float-body");
  const backdrop = overlay?.querySelector<HTMLButtonElement>(".preview-float-backdrop");
  if (!overlay || !card || !title || !body || !backdrop) return;

  let lastTrigger: HTMLElement | null = null;
  let closing = false;
  let closeTimer = 0;

  const finishClose = () => {
    overlay.classList.remove("is-open");
    overlay.hidden = true;
    overlay.removeAttribute("data-card");
    body.replaceChildren();
    lastTrigger?.classList.remove("is-lifted");
    document.documentElement.style.overflow = "";
    lastTrigger?.focus();
    lastTrigger = null;
    closing = false;
    card.style.transform = "";
  };

  const closePreview = () => {
    if (overlay.hidden || closing) return;
    closing = true;
    overlay.classList.remove("is-open");
    window.clearTimeout(closeTimer);

    if (!lastTrigger || reduceMotion.matches) {
      finishClose();
      return;
    }

    applyBox(card, lastTrigger.getBoundingClientRect());
    closeTimer = window.setTimeout(finishClose, 620);
  };

  const openPreview = (layer: HTMLElement) => {
    if (!overlay.hidden) return;
    lastTrigger = layer;
    closing = false;
    window.clearTimeout(closeTimer);

    const clone = layer.cloneNode(true) as HTMLElement;
    clone.removeAttribute("tabindex");
    clone.removeAttribute("role");
    clone.removeAttribute("aria-haspopup");
    clone.removeAttribute("aria-label");
    clone.classList.remove("is-hovered", "is-lifted", "is-drawn");
    clone.removeAttribute("data-line-reveal");
    clone.querySelector(".hero-caption, .scratch-caption")?.remove();
    useFullImage(clone);

    const from = layer.getBoundingClientRect();
    const to = previewBox(layer);
    title.textContent = cardTitle(layer);
    body.replaceChildren(clone);
    overlay.dataset.card = layer.dataset.card ?? "";
    overlay.hidden = false;
    document.documentElement.style.overflow = "hidden";
    layer.classList.add("is-lifted");
    applyBox(card, from);

    requestAnimationFrame(() => {
      overlay.classList.add("is-open");
      card.focus();
      applyBox(card, to);
    });
  };

  const triggerFromEvent = (event: Event) => {
    if (!(event.target instanceof Element)) return null;
    return event.target.closest<HTMLElement>(".hero-layer, .scratch-layer");
  };

  const onActivate = (event: Event) => {
    if (!overlay.hidden) return;
    const layer = triggerFromEvent(event);
    if (!layer) return;
    event.preventDefault();
    openPreview(layer);
  };

  const onOverlayKey = (event: KeyboardEvent) => {
    if (overlay.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closePreview();
    }
  };

  const onResize = () => {
    if (overlay.hidden || closing || !lastTrigger) return;
    applyBox(card, previewBox(lastTrigger));
  };

  document.addEventListener("click", onActivate);
  document.addEventListener("keydown", onOverlayKey);
  card.addEventListener("click", closePreview);
  backdrop.addEventListener("click", closePreview);
  window.addEventListener("resize", onResize);

  previewFloatCleanup = () => {
    document.removeEventListener("click", onActivate);
    document.removeEventListener("keydown", onOverlayKey);
    card.removeEventListener("click", closePreview);
    backdrop.removeEventListener("click", closePreview);
    window.removeEventListener("resize", onResize);
    window.clearTimeout(closeTimer);
    finishClose();
  };
}

export function initHomeUi() {
  document.documentElement.classList.add("line-ready");
  initHeroCollageSpread();
  initPreviewFloat();
}
