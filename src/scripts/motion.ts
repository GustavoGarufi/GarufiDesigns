import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import { onLineTip } from "./string";
import { initWorkViz } from "./work-viz";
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
  if (reduceMotion.matches) {
    setStaticState();
    return;
  }

  initHeroLayers();
}

export function restartMotion() {
  ScrollTrigger.getAll().forEach((item) => item.kill());
  initReveals();
  initMotion();
  initWorkViz();
  initCareer();
}

initReveals();
initCareer();
initMotion();
initWorkViz();

reduceMotion.addEventListener("change", () => {
  restartMotion();
});
