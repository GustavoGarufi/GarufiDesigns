import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const STACK_PARTS = [
  { selector: ".stack-ui", x: -42, y: -34, rotate: -7 },
  { selector: ".stack-api", x: 38, y: -12, rotate: 5 },
  { selector: ".stack-svc", x: -28, y: 22, rotate: -4 },
  { selector: ".stack-db", x: 34, y: 36, rotate: 6 },
] as const;

function panelTrigger(root: HTMLElement) {
  return root.closest(".work-panel") ?? root;
}

function setStackAssembled(root: HTMLElement) {
  gsap.set(root.querySelectorAll(".stack-part"), { x: 0, y: 0, rotate: 0 });
  root.querySelectorAll<SVGPathElement>(".stack-link").forEach((link) => {
    const length = link.getTotalLength();
    link.style.strokeDasharray = String(length);
    link.style.strokeDashoffset = "0";
  });
  root.querySelectorAll(".stack-node").forEach((node) => {
    node.classList.add("is-live");
  });
}

function initStack(root: HTMLElement) {
  const parts = STACK_PARTS.map((part) => ({
    ...part,
    el: root.querySelector<HTMLElement>(part.selector),
  })).filter((part) => part.el);

  const links = [...root.querySelectorAll<SVGPathElement>(".stack-link")];
  links.forEach((link) => {
    const length = link.getTotalLength();
    link.style.strokeDasharray = String(length);
    link.style.strokeDashoffset = String(length);
  });

  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: panelTrigger(root),
      start: "top 82%",
      end: "center 38%",
      scrub: 0.65,
    },
  });

  parts.forEach((part, index) => {
    timeline.fromTo(
      part.el,
      { x: part.x, y: part.y, rotate: part.rotate },
      { x: 0, y: 0, rotate: 0, ease: "none" },
      index * 0.08,
    );
  });

  links.forEach((link, index) => {
    timeline.to(
      link,
      { strokeDashoffset: 0, ease: "none" },
      0.28 + index * 0.06,
    );
  });

  timeline.eventCallback("onUpdate", () => {
    const live = timeline.progress() > 0.72;
    root.querySelectorAll(".stack-node").forEach((node) => {
      node.classList.toggle("is-live", live);
    });
  });
}

function placePackets(root: HTMLElement, progress: number) {
  const path = root.querySelector<SVGPathElement>(".pipe-route");
  const packets = [...root.querySelectorAll<SVGGElement>(".pipe-packet")];
  if (!path || packets.length === 0) return;

  const length = path.getTotalLength();
  const span = 0.72;
  packets.forEach((packet, index) => {
    const travel = Math.min(
      0.999,
      progress * span + index * ((1 - span) / Math.max(1, packets.length - 1)),
    );
    const point = path.getPointAtLength(travel * length);
    packet.setAttribute("transform", `translate(${point.x} ${point.y})`);
  });

  const stages = [...root.querySelectorAll<SVGGElement>(".pipe-stage")];
  stages.forEach((stage, index) => {
    const threshold = index / Math.max(1, stages.length - 1);
    stage.classList.toggle("is-live", progress >= threshold * 0.92);
  });

  const readout = root.querySelector<HTMLElement>(".pipe-readout");
  if (readout) {
    const rows = Math.round(24 + progress * 104);
    const checks = Math.round(progress * 128);
    const written = Math.round(progress * 96);
    readout.textContent = `Synthetic demo · batch 07 · ${rows} rows · ${checks} checks · ${written} written`;
  }
}

function initPipeline(root: HTMLElement) {
  placePackets(root, 0);

  ScrollTrigger.create({
    trigger: panelTrigger(root),
    start: "top 80%",
    end: "bottom 28%",
    scrub: 0.55,
    onUpdate: (self) => {
      placePackets(root, self.progress);
    },
  });
}

export function initWorkViz() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stack = document.querySelector<HTMLElement>("[data-viz='stack']");
  const pipeline = document.querySelector<HTMLElement>("[data-viz='pipeline']");

  if (stack) {
    if (reduceMotion.matches) setStackAssembled(stack);
    else initStack(stack);
  }

  if (pipeline) {
    if (reduceMotion.matches) placePackets(pipeline, 1);
    else initPipeline(pipeline);
  }
}
