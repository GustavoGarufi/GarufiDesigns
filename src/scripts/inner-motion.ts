import { initString, refreshString } from "./string";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const INTRO_SELECTOR = [
  ".inner-main .breadcrumbs",
  ".inner-main .service-back",
  ".inner-main > .inner-kicker",
  ".inner-main h1",
  ".inner-main .inner-lead",
].join(", ");

const SECTION_SELECTOR = [
  ".inner-main .info-card",
  ".inner-main .service-card",
  ".inner-main .fact-card",
  ".inner-main .inner-section",
  ".inner-main .faq-list > .inner-kicker",
  ".inner-main .faq-list > h2",
  ".inner-main .faq-item",
  ".inner-main .media-row",
  ".inner-main .contact-band",
  ".inner-main .experience-grid > *",
].join(", ");

let observer: IntersectionObserver | null = null;
let lineFrame = 0;
let stringRefreshTimer = 0;
let lastFaqScrollY = 0;

function scheduleStringRefresh() {
  window.clearTimeout(stringRefreshTimer);
  stringRefreshTimer = window.setTimeout(() => {
    stringRefreshTimer = 0;
    refreshString();
  }, 540);
}

function introTargets() {
  return [...document.querySelectorAll<HTMLElement>(INTRO_SELECTOR)];
}

function sectionTargets() {
  return [...document.querySelectorAll<HTMLElement>(SECTION_SELECTOR)];
}

function faqItems() {
  return [...document.querySelectorAll<HTMLElement>(".inner-main .faq-item")];
}

function faqAnswerHeight(item: HTMLElement) {
  const stored = Number(item.dataset.faqAnswerHeight || "0");
  if (stored > 0) return stored;
  const paragraph = item.querySelector<HTMLElement>(".faq-answer > p");
  return paragraph?.scrollHeight ?? 0;
}

function measureFaqAnswers() {
  faqItems().forEach((item) => {
    const paragraph = item.querySelector<HTMLElement>(".faq-answer > p");
    if (!paragraph) return;
    const height = paragraph.scrollHeight;
    item.dataset.faqAnswerHeight = String(height);
    item.style.setProperty("--faq-answer-height", `${height}px`);
  });
}

function faqProgressFromTop(top: number) {
  const start = window.innerHeight * 0.72;
  const end = window.innerHeight * 0.46;
  if (top >= start) return 0;
  if (top <= end) return 1;
  return (start - top) / (start - end);
}

function applyFaqProgress(item: HTMLElement, progress: number) {
  const next = Math.min(1, Math.max(0, progress));
  const previous = Number(item.dataset.faqProgress || "0");
  item.dataset.faqProgress = String(next);
  item.style.setProperty("--faq-progress", next.toFixed(4));
  item.classList.toggle("is-open", next >= 0.999);
  const answer = item.querySelector<HTMLElement>(".faq-answer");
  if (answer) answer.style.removeProperty("height");
  return Math.abs(next - previous) >= 0.001;
}

function syncFaqProgress() {
  const scrollingDown = window.scrollY >= lastFaqScrollY;
  lastFaqScrollY = window.scrollY;
  let changed = false;

  faqItems().forEach((item) => {
    const previous = Number(item.dataset.faqProgress || "0");
    const raw = faqProgressFromTop(item.getBoundingClientRect().top);
    const progress = scrollingDown ? Math.max(previous, raw) : Math.min(previous, raw);
    item.dataset.faqLatched = progress >= 0.999 ? "1" : "0";
    if (applyFaqProgress(item, progress)) changed = true;
  });

  if (changed) scheduleStringRefresh();
}

function setStaticState() {
  document.documentElement.classList.remove("inner-reveal");
  document.documentElement.classList.remove("faq-accordion");
  document.documentElement.classList.add("inner-ready");
  [...introTargets(), ...sectionTargets()].forEach((element) => {
    element.classList.add("is-drawn");
    element.style.removeProperty("--reveal-delay");
  });
  faqItems().forEach((item) => {
    item.classList.add("is-open");
    item.dataset.faqLatched = "1";
    item.dataset.faqProgress = "1";
    item.style.setProperty("--faq-progress", "1");
    const answer = item.querySelector<HTMLElement>(".faq-answer");
    if (answer) answer.style.removeProperty("height");
  });
  updateInnerLine(1);
}

function updateInnerLine(progress?: number) {
  const line = document.querySelector<HTMLElement>(".inner-line-fill");
  if (!line) return;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const amount = progress ?? Math.min(1, Math.max(0, window.scrollY / maxScroll));
  line.style.transform = `scaleY(${amount})`;
}

function revealVisible() {
  const limit = window.innerHeight * 0.92;
  sectionTargets().forEach((element) => {
    if (element.getBoundingClientRect().top < limit) {
      element.classList.add("is-drawn");
    }
  });
  syncFaqProgress();
  scheduleStringRefresh();
}

function bindObserver() {
  observer?.disconnect();
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          target.classList.add("is-drawn");
          observer?.unobserve(entry.target);
          scheduleStringRefresh();
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );

  sectionTargets().forEach((element) => observer?.observe(element));
}

function onScroll() {
  if (lineFrame) return;
  lineFrame = window.requestAnimationFrame(() => {
    lineFrame = 0;
    updateInnerLine();
    if (!reduceMotion.matches) syncFaqProgress();
  });
}

function initInnerMotion() {
  const main = document.querySelector(".inner-main");
  if (!main) return;

  initString();

  if (reduceMotion.matches) {
    setStaticState();
    refreshString();
    return;
  }

  document.documentElement.classList.add("inner-reveal");
  document.documentElement.classList.add("faq-accordion");
  introTargets().forEach((element, index) => {
    element.style.setProperty("--reveal-delay", `${index * 70}ms`);
    element.classList.remove("is-drawn");
  });
  sectionTargets().forEach((element) => element.classList.remove("is-drawn"));
  measureFaqAnswers();
  faqItems().forEach((item) => {
    item.classList.remove("is-open");
    item.dataset.faqLatched = "0";
    item.dataset.faqProgress = "0";
    applyFaqProgress(item, 0);
  });
  lastFaqScrollY = window.scrollY;
  document.documentElement.classList.add("inner-ready");

  requestAnimationFrame(() => {
    introTargets().forEach((element) => element.classList.add("is-drawn"));
    measureFaqAnswers();
    revealVisible();
    bindObserver();
    updateInnerLine();
    scheduleStringRefresh();
  });

  document.fonts?.ready.then(() => {
    if (reduceMotion.matches) return;
    measureFaqAnswers();
    faqItems().forEach((item) => {
      const answer = item.querySelector<HTMLElement>(".faq-answer");
      if (!answer) return;
      answer.style.height = `${faqAnswerHeight(item) * Number(item.dataset.faqProgress || "0")}px`;
    });
    scheduleStringRefresh();
  });
}

initInnerMotion();
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", () => {
  updateInnerLine();
  if (reduceMotion.matches) return;
  measureFaqAnswers();
  faqItems().forEach((item) => {
    const answer = item.querySelector<HTMLElement>(".faq-answer");
    if (!answer) return;
    answer.style.height = `${faqAnswerHeight(item) * Number(item.dataset.faqProgress || "0")}px`;
  });
  syncFaqProgress();
});
document.addEventListener("astro:page-load", initInnerMotion);
reduceMotion.addEventListener("change", initInnerMotion);
