type Point = { x: number; y: number };
type Sample = Point & { len: number };
export type LineTip = { x: number; y: number; drawn: number; length: number };
type Rect = { left: number; right: number; top: number; bottom: number };
type Gap = { top: number; bottom: number };
type Node = {
  x: number;
  y: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
};

const HOME_SECTION_SELECTOR =
  ".hero, #work, #scratch, #career, .capabilities, .services, #contact";
const INNER_SECTION_SELECTOR = ".inner-string-section";
const CARD_SELECTOR =
  ".work-panel, .scratch-stack .scratch-layer, .hero-portrait, .hero-collage, .info-card, .fact-card, .service-card, .contact-card, .contact-band, .experience-grid > article";
const INNER_BOX_SELECTOR = ".contact-band, .info-grid, .fact-grid, .service-row";
const TEXT_SELECTOR = "h1, h2, h3, p, li, dt, dd, a";

function sectionSelector() {
  return document.querySelector(HOME_SECTION_SELECTOR)
    ? HOME_SECTION_SELECTOR
    : INNER_SECTION_SELECTOR;
}

function isInnerStringPage() {
  return !document.querySelector(HOME_SECTION_SELECTOR) && !!document.querySelector(INNER_SECTION_SELECTOR);
}

function routeBounds() {
  const width = document.documentElement.clientWidth;
  if (!isInnerStringPage()) {
    const gutter = width < 900 ? 15 : 28;
    return {
      width,
      left: gutter,
      right: width - gutter,
      thickness: width < 900 ? 8 : 11,
      clearance: 18,
    };
  }

  const main = document.querySelector<HTMLElement>(".inner-main");
  const box = main
    ? pageRect(main)
    : { left: 20, right: width - 20, top: 0, bottom: 0 };
  const pad = width < 900 ? 9 : 24;
  const edge = width < 900 ? 7 : 18;
  return {
    width,
    left: Math.max(edge, box.left - pad),
    right: Math.min(width - edge, box.right + pad),
    thickness: width < 900 ? 7 : 9,
    clearance: width < 900 ? 28 : 40,
  };
}

function pageRect(el: Element): Rect {
  const rect = el.getBoundingClientRect();
  return {
    left: rect.left + window.scrollX,
    right: rect.right + window.scrollX,
    top: rect.top + window.scrollY,
    bottom: rect.bottom + window.scrollY,
  };
}

function inflate(rect: Rect, pad: number): Rect {
  return {
    left: rect.left - pad,
    right: rect.right + pad,
    top: rect.top - pad,
    bottom: rect.bottom + pad,
  };
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function textRects(el: HTMLElement, pad: number): Rect[] {
  const rects: Rect[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();

  while (node) {
    if (node.textContent?.trim()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width < 1 || rect.height < 1) continue;
        rects.push(
          inflate(
            {
              left: rect.left + window.scrollX,
              right: rect.right + window.scrollX,
              top: rect.top + window.scrollY,
              bottom: rect.bottom + window.scrollY,
            },
            pad,
          ),
        );
      }
    }
    node = walker.nextNode();
  }

  return rects;
}

function sectionObstacles(section: HTMLElement, pad: number): Rect[] {
  const cards = [...section.querySelectorAll<HTMLElement>(CARD_SELECTOR)]
    .filter((el) => el.getClientRects().length > 0)
    .map((el) => inflate(pageRect(el), pad));

  const texts = [...section.querySelectorAll<HTMLElement>(TEXT_SELECTOR)]
    .filter((el) => el.getClientRects().length > 0 && !el.closest(CARD_SELECTOR))
    .flatMap((el) => textRects(el, pad));

  return [...cards, ...texts];
}

function bandHits(
  y: number,
  x1: number,
  x2: number,
  obstacles: Rect[],
  thickness: number,
): boolean {
  const band: Rect = {
    left: Math.min(x1, x2),
    right: Math.max(x1, x2),
    top: y - thickness,
    bottom: y + thickness,
  };
  return obstacles.some((obstacle) => overlaps(band, obstacle));
}

function clearGaps(
  startY: number,
  endY: number,
  left: number,
  right: number,
  obstacles: Rect[],
  thickness: number,
): Gap[] {
  const gaps: Gap[] = [];
  let open: number | null = null;

  for (let y = startY; y <= endY; y += 3) {
    const clear = !bandHits(y, left, right, obstacles, thickness);
    if (clear && open === null) open = y;
    if (!clear && open !== null) {
      if (y - open >= 18) gaps.push({ top: open, bottom: y });
      open = null;
    }
  }

  if (open !== null && endY - open >= 18) {
    gaps.push({ top: open, bottom: endY });
  }

  return gaps;
}

function dist(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function nearly(a: number, b: number, epsilon = 1.2): boolean {
  return Math.abs(a - b) <= epsilon;
}

function pushOrtho(points: Point[], point: Point): void {
  const last = points[points.length - 1];
  if (!last) {
    points.push(point);
    return;
  }
  if (nearly(last.x, point.x) && nearly(last.y, point.y)) return;
  if (nearly(last.x, point.x) || nearly(last.y, point.y)) {
    points.push({
      x: nearly(last.x, point.x) ? last.x : point.x,
      y: nearly(last.y, point.y) ? last.y : point.y,
    });
    return;
  }
  points.push({ x: last.x, y: point.y });
  points.push(point);
}

function simplifyOrtho(points: Point[]): Point[] {
  const cleaned: Point[] = [];
  for (const point of points) {
    const last = cleaned[cleaned.length - 1];
    if (last && nearly(last.x, point.x) && nearly(last.y, point.y)) continue;
    cleaned.push(point);
  }

  const simplified: Point[] = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    const prev = simplified[simplified.length - 1];
    const point = cleaned[i];
    const next = cleaned[i + 1];
    if (
      prev &&
      next &&
      ((nearly(prev.x, point.x) && nearly(point.x, next.x)) ||
        (nearly(prev.y, point.y) && nearly(point.y, next.y)))
    ) {
      continue;
    }
    simplified.push(point);
  }
  return simplified;
}

function toward(from: Point, to: Point, distance: number): Point {
  const length = dist(from, to) || 1;
  const t = Math.min(1, distance / length);
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
  };
}

function roundedOrtho(points: Point[], radius: number): string {
  const pts = simplifyOrtho(points);
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const prev = pts[i - 1];
    const corner = pts[i];
    const next = pts[i + 1];
    const incoming = dist(prev, corner);
    const outgoing = dist(corner, next);
    const turn =
      (nearly(prev.x, corner.x) && nearly(corner.y, next.y)) ||
      (nearly(prev.y, corner.y) && nearly(corner.x, next.x));
    const r = turn ? Math.min(radius, incoming / 2, outgoing / 2) : 0;

    if (r < 2) {
      d += ` L ${corner.x} ${corner.y}`;
      continue;
    }

    const before = toward(corner, prev, r);
    const after = toward(corner, next, r);
    d += ` L ${before.x} ${before.y} Q ${corner.x} ${corner.y} ${after.x} ${after.y}`;
  }

  const last = pts[pts.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

function panelRail(panel: Rect, fromX: number, width: number, gutter: number): number {
  const pad = width < 900 ? 12 : 16;
  const leftRail = Math.max(gutter, panel.left - pad);
  const rightRail = Math.min(width - gutter, panel.right + pad);
  return Math.abs(fromX - leftRail) <= Math.abs(fromX - rightRail) ? leftRail : rightRail;
}

function firstContentTop(section: HTMLElement): number {
  const content = section.querySelector<HTMLElement>(
    "h1, h2, h3, p, .work-panel, .scratch-stack .scratch-layer, .hero-portrait, .hero-collage, .info-card, .fact-card, .service-card, .contact-card",
  );
  return content ? pageRect(content).top : pageRect(section).top + 48;
}

function lastContentBottom(section: HTMLElement): number {
  const nodes = [
    ...section.querySelectorAll<HTMLElement>(
      "h1, h2, h3, p, li, dt, dd, .work-panel, .scratch-stack .scratch-layer, .hero-portrait, .hero-collage, .info-card, .fact-card, .service-card, .contact-card",
    ),
  ].filter((el) => el.getClientRects().length > 0);

  if (nodes.length === 0) return pageRect(section).bottom - 48;
  return Math.max(...nodes.map((el) => pageRect(el).bottom));
}

function unionRects(rects: Rect[]): Rect | null {
  if (rects.length === 0) return null;
  return {
    left: Math.min(...rects.map((rect) => rect.left)),
    right: Math.max(...rects.map((rect) => rect.right)),
    top: Math.min(...rects.map((rect) => rect.top)),
    bottom: Math.max(...rects.map((rect) => rect.bottom)),
  };
}

function sectionContentRect(section: HTMLElement): Rect {
  if (section.classList.contains("contact-band")) return pageRect(section);

  const cards = [...section.querySelectorAll<HTMLElement>(CARD_SELECTOR)]
    .filter((el) => el.getClientRects().length > 0)
    .map((el) => pageRect(el));

  const texts = [...section.querySelectorAll<HTMLElement>("h1, h2, h3, p, li, dt, dd, a")]
    .filter(
      (el) =>
        el.getClientRects().length > 0 &&
        !el.closest(CARD_SELECTOR) &&
        !el.closest(".contact-band"),
    )
    .flatMap((el) => textRects(el, 0));

  return unionRects([...cards, ...texts]) ?? pageRect(section);
}

function innerSectionRails(section: HTMLElement): { left: number; right: number } {
  const width = document.documentElement.clientWidth;
  const box = sectionContentRect(section);
  const pad = width < 900 ? 10 : 22;
  const edge = width < 900 ? 8 : 16;
  let left = Math.max(edge, box.left - pad);
  let right = Math.min(width - edge, box.right + pad);

  if (left > box.left - 8) left = Math.max(edge, box.left - 8);
  if (right < box.right + 8) right = Math.min(width - edge, box.right + 8);
  if (right - left < 72) {
    const mid = (left + right) / 2;
    left = Math.max(edge, mid - 36);
    right = Math.min(width - edge, mid + 36);
  }

  return { left, right };
}

function innerSectionTop(section: HTMLElement): number {
  if (section.matches(INNER_BOX_SELECTOR)) return pageRect(section).top;
  return sectionContentRect(section).top;
}

function innerSectionBottom(section: HTMLElement): number {
  if (section.matches(INNER_BOX_SELECTOR)) return pageRect(section).bottom;
  return sectionContentRect(section).bottom;
}

function appendFooterEnd(points: Point[]): void {
  const footer = document.querySelector<HTMLElement>(".site-footer");
  const last = points[points.length - 1];
  if (!footer || !last) return;

  const box = pageRect(footer);
  const endY = Math.max(box.top + 18, box.bottom - 14);
  if (last.y < endY - 1) {
    pushOrtho(points, { x: last.x, y: endY });
  }
}

function crossYFor(
  section: HTMLElement,
  previous: HTMLElement | undefined,
  left: number,
  right: number,
  thickness: number,
): number {
  const box = pageRect(section);
  const obstacles = [
    ...(previous ? sectionObstacles(previous, thickness) : []),
    ...sectionObstacles(section, thickness),
  ];
  const clearance = routeBounds().clearance;
  if (isInnerStringPage() && previous) {
    const prevBottom = innerSectionBottom(previous);
    const nextTop = innerSectionTop(section);
    const mid = (prevBottom + nextTop) / 2;
    if (nextTop - prevBottom >= clearance * 2) {
      return Math.min(nextTop - clearance, Math.max(prevBottom + clearance, mid));
    }
    return mid;
  }
  const start = previous
    ? Math.max(pageRect(previous).top + clearance, lastContentBottom(previous) + clearance)
    : box.top + clearance;
  const limit = Math.min(box.bottom - clearance, firstContentTop(section) - clearance);
  const gaps = clearGaps(start, Math.max(start + 18, limit), left, right, obstacles, thickness * 0.5);
  if (gaps.length > 0) {
    const gap = gaps[0];
    return (gap.top + gap.bottom) / 2;
  }
  return Math.max(start, Math.min(limit, (start + limit) / 2));
}

function appendWorkRest(
  points: Point[],
  section: HTMLElement,
  width: number,
  gutter: number,
): void {
  const panels = [...section.querySelectorAll<HTMLElement>(".work-panel")]
    .filter((panel) => panel.getClientRects().length > 0)
    .map((panel) => pageRect(panel));
  const box = pageRect(section);

  if (panels.length === 0) {
    const last = points[points.length - 1];
    pushOrtho(points, { x: last?.x ?? gutter, y: box.bottom - 8 });
    return;
  }

  panels.forEach((panel, index) => {
    const from = points[points.length - 1] ?? { x: gutter, y: box.top + 18 };
    const rail = panelRail(panel, from.x, width, gutter);
    const approachY = index === 0 ? from.y : Math.max(from.y, panel.top - 14);
    pushOrtho(points, { x: rail, y: approachY });
    pushOrtho(points, { x: rail, y: Math.max(approachY + 18, panel.bottom + 10) });
  });

  const last = points[points.length - 1];
  pushOrtho(points, {
    x: last.x,
    y: Math.min(box.bottom - 8, Math.max(last.y + 12, panels[panels.length - 1].bottom + 28)),
  });
}

function buildRestRoute(): Point[] {
  const { width, left, right, thickness } = routeBounds();
  const gutter = left;
  const sections = [...document.querySelectorAll<HTMLElement>(sectionSelector())];
  const inner = isInnerStringPage();
  const firstRails = inner && sections[0] ? innerSectionRails(sections[0]) : { left, right };
  const points: Point[] = [{ x: firstRails.left, y: 0 }];
  let side: "left" | "right" = "left";

  sections.forEach((section, index) => {
    const box = pageRect(section);
    const rails = inner ? innerSectionRails(section) : { left, right };
    const previousRails =
      inner && index > 0 ? innerSectionRails(sections[index - 1]) : { left, right };

    if (index > 0) {
      const y = crossYFor(section, sections[index - 1], left, right, thickness);
      const previous = points[points.length - 1];
      const leavingWork = sections[index - 1]?.id === "work";
      const enteringWork = section.id === "work";
      const startX = leavingWork && previous ? previous.x : side === "left" ? previousRails.left : previousRails.right;
      if (previous && previous.y < y - 2) {
        pushOrtho(points, { x: startX, y });
      } else if (previous && !nearly(previous.x, startX)) {
        pushOrtho(points, { x: startX, y: previous.y });
        pushOrtho(points, { x: startX, y });
      }

      if (enteringWork) {
        appendWorkRest(points, section, width, gutter);
        return;
      }

      const endX = side === "left" ? rails.right : rails.left;
      pushOrtho(points, { x: endX, y });
      side = side === "left" ? "right" : "left";
    }

    if (section.id === "work") {
      appendWorkRest(points, section, width, gutter);
      return;
    }

    const sideX = side === "left" ? rails.left : rails.right;
    const endY = inner ? innerSectionBottom(section) - 2 : box.bottom - 8;
    pushOrtho(points, { x: sideX, y: endY });
  });

  appendFooterEnd(points);
  return simplifyOrtho(points);
}

function samplePathCount(path: SVGPathElement, count: number): Point[] {
  return samplePathMeasured(path, count);
}

function samplePathMeasured(path: SVGPathElement, count: number): Sample[] {
  const length = path.getTotalLength();
  const points: Sample[] = [];
  for (let i = 0; i <= count; i += 1) {
    const len = (i / count) * length;
    const point = path.getPointAtLength(len);
    points.push({ x: point.x, y: point.y, len });
  }
  return points;
}

function isHorizontalStep(from: Sample, to: Sample): boolean {
  return Math.abs(to.y - from.y) < 8 && Math.abs(to.x - from.x) > 2;
}

function drawnLengthForFront(samples: Sample[], frontY: number): number {
  if (samples.length === 0) return 0;

  let drawn = 0;
  let index = 0;

  while (index < samples.length) {
    const current = samples[index];
    const next = samples[index + 1];

    if (next && isHorizontalStep(current, next)) {
      const crossY = current.y;
      if (frontY < crossY - 1) return drawn;

      let end = index + 1;
      while (end + 1 < samples.length && Math.abs(samples[end + 1].y - crossY) < 8) {
        end += 1;
      }

      const run = Math.max(1, samples[end].len - current.len);
      const span = Math.max(72, Math.min(210, run * 0.24));
      const t = Math.min(1, Math.max(0, (frontY - crossY) / span));
      drawn = current.len + run * t;
      if (t < 1) return drawn;
      index = end + 1;
      continue;
    }

    if (current.y <= frontY) {
      drawn = current.len;
      index += 1;
      continue;
    }

    const previous = samples[index - 1];
    if (previous && current.y > previous.y) {
      const t = (frontY - previous.y) / (current.y - previous.y);
      drawn = previous.len + (current.len - previous.len) * Math.min(1, Math.max(0, t));
    }
    return drawn;
  }

  return samples[samples.length - 1].len;
}

function tipAtLength(samples: Sample[], drawn: number): Point {
  if (samples.length === 0) return { x: 0, y: 0 };
  if (drawn <= 0) return samples[0];

  for (let i = 1; i < samples.length; i += 1) {
    const previous = samples[i - 1];
    const current = samples[i];
    if (current.len >= drawn) {
      const span = current.len - previous.len || 1;
      const t = (drawn - previous.len) / span;
      return {
        x: previous.x + (current.x - previous.x) * t,
        y: previous.y + (current.y - previous.y) * t,
      };
    }
  }

  return samples[samples.length - 1];
}

function nodesFrom(points: Point[]): Node[] {
  return points.map((point) => ({
    x: point.x,
    y: point.y,
    ox: 0,
    oy: 0,
    vx: 0,
    vy: 0,
  }));
}

function cablePath(points: Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    d += ` C ${p1.x + (p2.x - p0.x) / 6} ${p1.y + (p2.y - p0.y) / 6}, ${p2.x - (p3.x - p1.x) / 6} ${p2.y - (p3.y - p1.y) / 6}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function pathFromNodes(nodes: Node[]): string {
  return cablePath(nodes.map((node) => ({ x: node.x + node.ox, y: node.y + node.oy })));
}

let started = false;
let relayoutString: (() => void) | undefined;
const tipListeners = new Set<(tip: LineTip) => void>();

export function refreshString() {
  relayoutString?.();
}

export function onLineTip(listener: (tip: LineTip) => void) {
  tipListeners.add(listener);
  return () => tipListeners.delete(listener);
}

function emitTip(tip: LineTip) {
  tipListeners.forEach((listener) => listener(tip));
}

function stringEls() {
  const svg = document.querySelector<SVGSVGElement>(".site-string");
  const core = svg?.querySelector<SVGPathElement>(".site-string-core");
  const glow = svg?.querySelector<SVGPathElement>(".site-string-glow");
  if (!svg || !core || !glow) return null;
  return { svg, core, glow };
}

export function initString() {
  if (started) {
    refreshString();
    return;
  }

  if (!stringEls()) return;

  started = true;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let nodes: Node[] = [];
  let samples: Sample[] = [];
  let restPath = "";
  let restLength = 0;
  let frame = 0;
  let lastTime = 0;
  let introFrame = 0;
  let introUntil = 0;
  const pointer = { x: 0, y: 0, active: false };

  const drawState = { value: 0 };

  const applyDraw = (length: number) => {
    const els = stringEls();
    if (!els) return;
    const offset = String(length * (1 - drawState.value));
    els.core.style.strokeDashoffset = offset;
    els.glow.style.strokeDashoffset = offset;
  };

  const setPath = (d: string) => {
    const els = stringEls();
    if (!els) return 0;
    els.core.setAttribute("d", d);
    els.glow.setAttribute("d", d);
    const length = els.core.getTotalLength();
    els.core.style.strokeDasharray = String(length);
    els.glow.style.strokeDasharray = String(length);
    applyDraw(length);
    return length;
  };

  const hoverRadius = () => (document.documentElement.clientWidth < 900 ? 36 : 48);

  const displaced = () =>
    nodes.some(
      (node) => Math.hypot(node.ox, node.oy) > 0.4 || Math.hypot(node.vx, node.vy) > 1.2,
    );

  const paint = () => {
    if (reduceMotion.matches || !displaced()) {
      return setPath(restPath || roundedOrtho(buildRestRoute(), 18));
    }
    return setPath(pathFromNodes(nodes));
  };

  const pointerNearLine = () => {
    if (!pointer.active || nodes.length === 0) return false;
    const radius = hoverRadius();
    return nodes.some(
      (node) => Math.hypot(node.x + node.ox - pointer.x, node.y + node.oy - pointer.y) < radius,
    );
  };

  const stepPhysics = (dt: number, hovering: boolean) => {
    const spring = hovering ? 26 : 12;
    const tension = 0.2;
    const damp = hovering ? 0.84 : 0.91;
    const radius = hoverRadius();
    const limit = hovering ? 64 : 48;
    let moving = false;

    for (let i = 1; i < nodes.length - 1; i += 1) {
      const node = nodes[i];
      const prev = nodes[i - 1];
      const next = nodes[i + 1];
      let ax = -spring * node.ox + tension * (prev.ox - 2 * node.ox + next.ox) * 60;
      let ay = -spring * node.oy + tension * (prev.oy - 2 * node.oy + next.oy) * 60;

      if (hovering) {
        const dx = node.x + node.ox - pointer.x;
        const dy = node.y + node.oy - pointer.y;
        const distToPointer = Math.hypot(dx, dy);
        if (distToPointer < radius && distToPointer > 0.1) {
          const force = (1 - distToPointer / radius) ** 2 * 2400;
          ax += (dx / distToPointer) * force;
          ay += (dy / distToPointer) * force;
        }
      }

      node.vx = (node.vx + ax * dt) * damp;
      node.vy = (node.vy + ay * dt) * damp;
      node.ox += node.vx * dt;
      node.oy += node.vy * dt;

      const mag = Math.hypot(node.ox, node.oy);
      if (mag > limit) {
        node.ox *= limit / mag;
        node.oy *= limit / mag;
      }

      if (Math.hypot(node.vx, node.vy) > 1.2 || mag > 0.4) moving = true;
    }

    nodes[0].ox = nodes[0].oy = nodes[0].vx = nodes[0].vy = 0;
    const last = nodes[nodes.length - 1];
    last.ox = last.oy = last.vx = last.vy = 0;
    return moving;
  };

  const tick = (time: number) => {
    frame = 0;
    if (reduceMotion.matches || nodes.length === 0) return;

    const dt = Math.min(0.033, Math.max(0.008, (time - lastTime) / 1000 || 0.016));
    lastTime = time;

    const hovering = pointerNearLine();
    const moving = stepPhysics(dt, hovering);
    if (!hovering && !moving && !displaced()) {
      for (const node of nodes) {
        node.ox = node.oy = node.vx = node.vy = 0;
      }
      paint();
      return;
    }

    paint();
    frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (reduceMotion.matches || frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const frontY = () => {
    const lead = window.scrollY + window.innerHeight * 0.74;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const remaining = Math.max(0, maxScroll - window.scrollY);
    const runway = window.innerHeight * 0.45;
    if (remaining >= runway) return lead;
    const pageBottom =
      Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) + 48;
    const t = 1 - remaining / runway;
    return lead + (pageBottom - lead) * t;
  };

  const publishDraw = (drawn: number) => {
    restLength = samples[samples.length - 1]?.len ?? restLength;
    drawState.value = restLength > 0 ? Math.min(1, Math.max(0, drawn / restLength)) : 1;
    applyDraw(stringEls()?.core.getTotalLength() ?? 0);
    const tip = tipAtLength(samples, drawn);
    emitTip({ x: tip.x, y: tip.y, drawn, length: restLength });
  };

  const syncDraw = (drawn = drawnLengthForFront(samples, frontY())) => {
    if (reduceMotion.matches) {
      publishDraw(restLength);
      return;
    }
    publishDraw(drawn);
  };

  const layout = () => {
    const els = stringEls();
    if (!els) return;

    const width = document.documentElement.clientWidth;
    const height = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
    );

    els.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    els.svg.setAttribute("width", String(width));
    els.svg.setAttribute("height", String(height));

    const radius = width < 900 ? 14 : 20;
    restPath = roundedOrtho(buildRestRoute(), radius);
    els.core.setAttribute("d", restPath);
    const spacing = width < 900 ? 10 : 12;
    restLength = els.core.getTotalLength();
    const count = Math.max(8, Math.round(restLength / spacing));
    samples = samplePathMeasured(els.core, count);
    nodes = nodesFrom(samples);
    paint();

    if (reduceMotion.matches) {
      syncDraw(restLength);
      return;
    }

    if (performance.now() < introUntil) {
      applyDraw(els.core.getTotalLength());
      return;
    }

    syncDraw();
  };

  const playIntro = () => {
    if (reduceMotion.matches || samples.length === 0) {
      syncDraw(restLength);
      return;
    }

    const target = drawnLengthForFront(samples, frontY());
    const startedAt = performance.now();
    introUntil = startedAt + 1100;
    const startDrawn = 0;

    const step = (time: number) => {
      const t = Math.min(1, (time - startedAt) / 1100);
      const eased = 1 - (1 - t) ** 3;
      const liveTarget = drawnLengthForFront(samples, frontY());
      syncDraw(startDrawn + (Math.max(target, liveTarget) - startDrawn) * eased);
      if (t < 1) {
        introFrame = requestAnimationFrame(step);
        return;
      }
      introFrame = 0;
      introUntil = 0;
      syncDraw();
    };

    introFrame = requestAnimationFrame(step);
  };

  layout();
  playIntro();

  const relayout = () => {
    layout();
  };

  relayoutString = relayout;

  window.addEventListener("resize", relayout);
  window.addEventListener("load", relayout);
  reduceMotion.addEventListener("change", relayout);
  new ResizeObserver(relayout).observe(document.body);

  window.addEventListener(
    "scroll",
    () => {
      if (introFrame) return;
      syncDraw();
    },
    { passive: true },
  );

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || reduceMotion.matches) return;
      pointer.x = event.clientX + window.scrollX;
      pointer.y = event.clientY + window.scrollY;
      pointer.active = true;
      if (pointerNearLine() || displaced()) wake();
    },
    { passive: true },
  );

  window.addEventListener("pointerleave", () => {
    pointer.active = false;
    wake();
  });

  if (document.fonts?.ready) {
    document.fonts.ready.then(relayout).catch(() => undefined);
  }
}
