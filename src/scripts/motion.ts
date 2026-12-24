import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function setStaticState() {
  gsap.set(
    [
      ".hero-kicker",
      ".hero-name span",
      ".hero-role",
      ".hero-copy",
      ".hero-meta",
      ".hero-plane",
      ".work-panel",
      ".scratch-layer",
    ],
    { clearProps: "all" },
  );
}

function initMotion() {
  if (reduceMotion.matches) {
    setStaticState();
    return;
  }

  const mm = gsap.matchMedia();

  mm.add(
    "(prefers-reduced-motion: no-preference) and (min-width: 900px)",
    () => {
    const hero = gsap.timeline({
      scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "+=140%",
        scrub: 0.8,
        pin: true,
      },
    });

    hero
      .to(".hero-plane-a", { xPercent: -10, yPercent: 8, rotate: -6 }, 0)
      .to(".hero-plane-b", { xPercent: 8, yPercent: -8, rotate: 5 }, 0)
      .to(".hero-plane-c", { yPercent: 16, scaleX: 1.08 }, 0)
      .to(".hero-name .line-a", { xPercent: -2 }, 0)
      .to(".hero-name .line-b", { xPercent: 3 }, 0)
      .to(".hero-role", { yPercent: 18, letterSpacing: "0.18em" }, 0)
      .to(".hero-copy", { y: 18 }, 0.15)
      .to(".hero-meta", { y: 12 }, 0.1);

    const work = gsap.timeline({
      scrollTrigger: {
        trigger: ".work",
        start: "top top",
        end: "+=220%",
        scrub: 0.7,
        pin: true,
      },
    });

    work
      .fromTo(
        ".work-panel-1",
        { xPercent: -8, yPercent: 10, rotate: -4 },
        { xPercent: 0, yPercent: 0, rotate: 0 },
        0,
      )
      .fromTo(
        ".work-panel-2",
        { xPercent: 10, yPercent: -8, rotate: 4 },
        { xPercent: 4, yPercent: 3, rotate: 1 },
        0.12,
      )
      .fromTo(
        ".work-panel-3",
        { xPercent: -4, yPercent: 12, rotate: -2 },
        { xPercent: 6, yPercent: 6, rotate: -0.5 },
        0.24,
      )
      .to(".work-panel-1", { yPercent: -4 }, 0.7)
      .to(".work-panel-2", { xPercent: 0, yPercent: 0 }, 0.7)
      .to(".work-panel-3", { xPercent: 2, yPercent: 3 }, 0.7);

    gsap.fromTo(
      ".scratch-layer",
      { y: 80, rotate: (index) => (index - 1) * 4 },
      {
        y: 0,
        rotate: 0,
        stagger: 0.12,
        ease: "none",
        scrollTrigger: {
          trigger: ".scratch",
          start: "top 75%",
          end: "top 20%",
          scrub: 0.6,
        },
      },
    );
    },
  );

  mm.add(
    "(prefers-reduced-motion: no-preference) and (max-width: 899px)",
    () => {
      gsap.fromTo(
        ".hero-plane-a, .hero-plane-b",
        { y: 24 },
        {
          y: -16,
          ease: "none",
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        },
      );

      gsap.fromTo(
        ".work-panel",
        { y: 36, rotate: (index) => (index - 1) * 2 },
        {
          y: 0,
          rotate: 0,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: ".work",
            start: "top 80%",
            end: "top 25%",
            scrub: 0.6,
          },
        },
      );
    },
  );
}

initMotion();

reduceMotion.addEventListener("change", () => {
  ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  initMotion();
});
