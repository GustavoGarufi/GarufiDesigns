import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import { initString, onLineTip, refreshString } from "./string";
import { initWorkViz } from "./work-viz";
import { initTrailer } from "./trailer";
import { initCareer } from "./career";

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let revealsBound = false;

const REVEAL_SELECTOR = [
  ".hero-kicker",
  ".hero-brand",
  ".hero-title",
  ".hero-lead",
  ".hero-copy",
  ".hero-actions",
  ".hero-founder",
  ".hero-location",
  ".hero-collage",
  ".work-intro",
  ".work-panel",
  ".scratch-copy",
  ".scratch-stack .scratch-layer",
  ".career > .section-kicker",
  ".career > h2",
  ".career-stage",
  ".capabilities > .section-kicker",
  ".capabilities > h2",
  ".capability-grid > div",
  ".services > .section-kicker",
  ".services > h2",
  ".services li",
  ".contact > *",
  ".site-footer",
].join(", ");

function revealTargets() {
  return [...document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR)];
}

function setStaticState() {
  document.documentElement.classList.remove("line-reveal");
  document.documentElement.classList.add("line-ready");
  revealTargets().forEach((element) => {
    element.removeAttribute("data-line-reveal");
    element.classList.remove("is-drawn");
  });
  gsap.set([".work-panel", ".scratch-stack .scratch-layer"], { clearProps: "all" });
}

function syncReveals(tipY: number) {
  const lead = 28;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const atEnd = window.scrollY >= maxScroll - 2;
  revealTargets().forEach((element) => {
    const top = element.getBoundingClientRect().top + window.scrollY;
    const drawn = atEnd || tipY >= top - lead;
    element.classList.toggle("is-drawn", drawn);
    if (element.classList.contains("career-stage")) {
      element.classList.toggle("is-reached", drawn);
    }
  });
}

function initReveals() {
  if (reduceMotion.matches) {
    setStaticState();
    return;
  }

  document.documentElement.classList.add("line-reveal");
  revealTargets().forEach((element) => {
    element.setAttribute("data-line-reveal", "");
    element.classList.remove("is-drawn");
  });
  document.documentElement.classList.add("line-ready");

  if (revealsBound) return;
  revealsBound = true;
  onLineTip((tip) => syncReveals(tip.y));
}

let collageSpreadCleanup: (() => void) | null = null;

function initHeroCollageSpread() {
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

let previewFloatCleanup: (() => void) | null = null;

function cardTitle(layer: HTMLElement) {
  if (layer.dataset.card === "portrait") return "Gustavo Garufi";
  if (layer.dataset.card === "interface") return "Engineering stack";
  return layer.querySelector("figcaption")?.textContent?.trim() || layer.getAttribute("aria-label") || "Preview";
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

function initPreviewFloat() {
  previewFloatCleanup?.();
  previewFloatCleanup = null;

  const overlay = document.querySelector<HTMLElement>(".preview-float");
  const card = overlay?.querySelector<HTMLElement>(".preview-float-card");
  const title = overlay?.querySelector<HTMLElement>(".preview-float-title");
  const body = overlay?.querySelector<HTMLElement>(".preview-float-body");
  const backdrop = overlay?.querySelector<HTMLButtonElement>(".preview-float-backdrop");
  if (!overlay || !card || !title || !body || !backdrop) return;

  let lastTrigger: HTMLElement | null = null;
  let floatTween: gsap.core.Tween | null = null;
  let motionTween: gsap.core.Tween | null = null;
  let closing = false;

  const stopMotion = () => {
    floatTween?.kill();
    motionTween?.kill();
    floatTween = null;
    motionTween = null;
    gsap.set(card, { clearProps: "transform" });
  };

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
  };

  const closePreview = () => {
    if (overlay.hidden || closing) return;
    closing = true;
    overlay.classList.remove("is-open");
    stopMotion();

    if (!lastTrigger || reduceMotion.matches) {
      finishClose();
      return;
    }

    const from = lastTrigger.getBoundingClientRect();
    motionTween = gsap.to(card, {
      left: from.left,
      top: from.top,
      width: from.width,
      height: from.height,
      duration: 0.62,
      ease: "power3.inOut",
      onComplete: finishClose,
    });
  };

  const openPreview = (layer: HTMLElement) => {
    if (!overlay.hidden) return;
    lastTrigger = layer;
    closing = false;
    stopMotion();

    const clone = layer.cloneNode(true) as HTMLElement;
    clone.removeAttribute("tabindex");
    clone.removeAttribute("role");
    clone.removeAttribute("aria-haspopup");
    clone.removeAttribute("aria-label");
    clone.classList.remove("is-hovered", "is-lifted", "is-drawn");
    clone.removeAttribute("data-line-reveal");
    clone.querySelector("figcaption")?.remove();

    const from = layer.getBoundingClientRect();
    const to = previewBox(layer);
    title.textContent = cardTitle(layer);
    body.replaceChildren(clone);
    overlay.dataset.card = layer.dataset.card ?? "";
    overlay.hidden = false;
    document.documentElement.style.overflow = "hidden";
    layer.classList.add("is-lifted");

    gsap.set(card, {
      left: from.left,
      top: from.top,
      width: from.width,
      height: from.height,
      x: 0,
      y: 0,
    });

    requestAnimationFrame(() => {
      overlay.classList.add("is-open");
      card.focus();
    });

    if (reduceMotion.matches) {
      gsap.set(card, to);
      return;
    }

    motionTween = gsap.to(card, {
      ...to,
      duration: 0.78,
      ease: "power3.inOut",
      onComplete: () => {
        floatTween = gsap.to(card, {
          y: -10,
          duration: 2.5,
          yoyo: true,
          repeat: -1,
          ease: "sine.inOut",
        });
      },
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

  const onKey = (event: KeyboardEvent) => {
    if (!overlay.hidden) return;
    if (event.key !== "Enter" && event.key !== " ") return;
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
    stopMotion();
    gsap.set(card, previewBox(lastTrigger));
    if (!reduceMotion.matches) {
      floatTween = gsap.to(card, {
        y: -10,
        duration: 2.5,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    }
  };

  document.addEventListener("click", onActivate);
  document.addEventListener("keydown", onKey);
  document.addEventListener("keydown", onOverlayKey);
  card.addEventListener("click", closePreview);
  backdrop.addEventListener("click", closePreview);
  window.addEventListener("resize", onResize);

  previewFloatCleanup = () => {
    document.removeEventListener("click", onActivate);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("keydown", onOverlayKey);
    card.removeEventListener("click", closePreview);
    backdrop.removeEventListener("click", closePreview);
    window.removeEventListener("resize", onResize);
    stopMotion();
    finishClose();
  };
}

function initHeroLayers() {
  if (reduceMotion.matches) {
    gsap.set([".hero-slot-logo", ".hero-slot-jump", ".hero-slot-interface", ".hero-slot-portrait"], {
      clearProps: "transform",
    });
    return;
  }

  const hero = document.querySelector<HTMLElement>(".hero");
  if (!hero) return;

  if (window.matchMedia("(max-width: 899px)").matches) {
    gsap.set([".hero-slot-logo", ".hero-slot-jump", ".hero-slot-interface", ".hero-slot-portrait"], {
      clearProps: "transform",
    });
    return;
  }

  gsap.fromTo(
    ".hero-slot-logo",
    { y: 18, rotate: -2 },
    {
      y: -16,
      rotate: 1.5,
      ease: "none",
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      },
    },
  );

  gsap.fromTo(
    ".hero-slot-jump",
    { y: 10, x: 8 },
    {
      y: -28,
      x: -10,
      ease: "none",
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      },
    },
  );

  gsap.fromTo(
    ".hero-slot-interface",
    { y: 12 },
    {
      y: -22,
      ease: "none",
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      },
    },
  );

  gsap.fromTo(
    ".hero-slot-portrait",
    { y: 0 },
    {
      y: 18,
      ease: "none",
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      },
    },
  );
}

function initMotion() {
  initHeroCollageSpread();
  initPreviewFloat();
  if (reduceMotion.matches) {
    setStaticState();
    return;
  }

  initHeroLayers();
}

initReveals();
initCareer();
initString();
initMotion();
initWorkViz();
initTrailer();

reduceMotion.addEventListener("change", () => {
  ScrollTrigger.getAll().forEach((item) => item.kill());
  initReveals();
  initMotion();
  initWorkViz();
  initCareer();
  refreshString();
});
