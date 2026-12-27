import gsap from "gsap";
import { onLineTip } from "./string";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let careerBound = false;

export function initCareer() {
  const section = document.querySelector<HTMLElement>("#career");
  const fill = section?.querySelector<HTMLElement>(".career-timeline-fill");
  const stages = [...(section?.querySelectorAll<HTMLElement>(".career-stage") ?? [])];
  if (!section || !fill || stages.length === 0) return;

  section.classList.remove("is-live");
  stages.forEach((stage) => stage.classList.add("is-reached"));
  gsap.set(fill, { scaleY: 1 });

  if (reduceMotion.matches) return;

  section.classList.add("is-live");
  stages.forEach((stage) => stage.classList.remove("is-reached"));
  gsap.set(fill, { scaleY: 0, transformOrigin: "top center" });

  if (careerBound) return;
  careerBound = true;

  onLineTip((tip) => {
    const liveSection = document.querySelector<HTMLElement>("#career");
    const liveFill = liveSection?.querySelector<HTMLElement>(".career-timeline-fill");
    if (!liveSection || !liveFill || reduceMotion.matches) return;

    const top = liveSection.getBoundingClientRect().top + window.scrollY;
    const bottom = liveSection.getBoundingClientRect().bottom + window.scrollY;
    const progress = Math.min(1, Math.max(0, (tip.y - top) / Math.max(1, bottom - top)));
    gsap.set(liveFill, { scaleY: progress, transformOrigin: "top center" });
  });
}
