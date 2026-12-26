export type VisitEvent = "calc_field" | "calc_blocked" | "result_seen" | "section_seen" | "page_leave" | "dead_tap";
export type BlockReason = "terms" | "missing" | "unmatched" | "invalid" | "entry";
type Stage = "landed" | "typed" | "blocked" | "answered" | "moved_on";
type Params = Record<string, string | number>;

const RANK: Record<Stage, number> = { landed: 0, typed: 1, blocked: 2, answered: 2, moved_on: 3 };
const PARTS = "[data-visit-section], section[id]";
const CONTROL = 'button, input, select, textarea, label, [role="button"], [role="option"], [role="radio"], [role="tab"]';
const WORKS = `a, summary, iframe, video, ${CONTROL}`;
const PASSING_KEYS = ["Tab", "Shift", "Control", "Alt", "Meta", "Escape"];
const EXAMPLE = "example";
const LOOK_MS = 500;
const STAY_MS = 1000;

const opened = (path: string) => ({
  path,
  view: Math.floor(Math.random() * 1e9),
  stage: "landed" as Stage,
  before: "landed" as Stage,
  left: "",
  acted: false,
  asked: undefined as { calc: string; at: number } | undefined,
  calc: "none",
  field: "none",
  section: "none",
  spent: 0,
  shownAt: 0,
  seen: new Set<string>(),
  since: new WeakMap<Element, number>(),
});

let send: ((name: VisitEvent, params: Params) => void) | undefined;
let page = opened("");
let pressed: string | undefined;
let taps: { x: number; y: number; at: number }[] = [];
const sent = new Set<string>();

const named = (el: Element, attribute: string) => el.closest(`[${attribute}]`)?.getAttribute(attribute) || undefined;
const nameOf = (part: Element | null) => part?.getAttribute("data-visit-section") || part?.id || "none";

function once(key: string, name: VisitEvent, params: Params): void {
  if (sent.has(key)) return;
  sent.add(key);
  send?.(name, params);
}

function reach(next: Stage): void {
  if (RANK[next] < RANK[page.stage]) return;
  if (page.stage !== "moved_on") page.before = page.stage;
  page.stage = next;
}

function secondsBucket(): string {
  const seconds = (page.spent + (page.shownAt ? Date.now() - page.shownAt : 0)) / 1000;
  if (seconds < 3) return "under_3";
  if (seconds < 10) return "3_to_10";
  if (seconds < 30) return "10_to_30";
  if (seconds < 60) return "30_to_60";
  return seconds < 180 ? "60_to_180" : "over_180";
}

function fieldUsed(field: string): void {
  page.field = field;
  const boxes = [...document.querySelectorAll(`[data-visit-calc="${page.calc}"] [data-visit-field]`)];
  const names = [...new Set(boxes.map((box) => box.getAttribute("data-visit-field")))].filter((name) => name !== EXAMPLE);
  if (field !== EXAMPLE) reach("typed");
  once(`calc_field ${page.path} ${page.calc} ${field}`, "calc_field", {
    calc_type: page.calc,
    field,
    field_order: field === EXAMPLE ? 0 : names.indexOf(field) + 1,
  });
}

function followed(link: HTMLAnchorElement, e: MouseEvent): void {
  if (!/^https?:$/.test(link.protocol)) return;
  // A page of this site opened in a new tab or window (the terms), or saved as a file, is a look aside.
  const aside = link.target === "_blank" || e.ctrlKey || e.metaKey || e.shiftKey || link.getAttribute("download") !== null;
  if (link.host !== location.host || (link.pathname !== location.pathname && !aside)) reach("moved_on");
}

function tapped(target: Element, x: number, y: number): void {
  const at = Date.now();
  // A triple click on text selects it.
  if (target.closest(WORKS) || window.getSelection()?.isCollapsed === false) {
    taps = [];
    return;
  }
  taps = [...taps.filter((t) => at - t.at < 2000 && Math.hypot(t.x - x, t.y - y) < 24), { x, y, at }];
  if (taps.length < 3) return;
  taps = [];
  const section = nameOf(target.closest(PARTS));
  const kind = target.closest("table")
    ? "table"
    : target.closest("svg, img, picture, canvas")
      ? "image"
      : target.closest("p, li, dt, dd, h1, h2, h3, h4, figcaption, blockquote")
        ? "text"
        : "other";
  once(`dead_tap ${page.path} ${section} ${kind}`, "dead_tap", { section, kind });
}

function onAction(e: Event): void {
  const target = e.target as Element | null;
  // Only the visitor's own hand. What a script puts back in a field may be the browser's memory, not an entry.
  if (!e.isTrusted || !target?.closest) return;
  const field = named(target, "data-visit-field");
  if (e.type === "input") {
    // A phone keyboard's arrows move to a list with no press: there, focus is the visitor's hand.
    if (field && (pressed === field || target === document.activeElement)) {
      page.calc = named(target, "data-visit-calc") ?? page.calc;
      fieldUsed(field);
    }
    return;
  }
  page.acted = true;
  if (e.type === "wheel") return;
  page.calc = named(target, "data-visit-calc") ?? page.calc;
  if (e.type === "pointerdown") {
    pressed = field;
  } else if (e.type === "pointerup") {
    // Not on click: Safari on a phone sends none for plain text or a picture.
    if (!(e as MouseEvent).button) tapped(target, (e as MouseEvent).clientX, (e as MouseEvent).clientY);
  } else if (e.type === "keydown") {
    if (field && !PASSING_KEYS.includes((e as KeyboardEvent).key)) fieldUsed(field);
  } else {
    const link = target.closest<HTMLAnchorElement>("a[href]");
    if (link) return followed(link, e as MouseEvent);
    // The words of help beside a box are not the box.
    if (field && target.closest(CONTROL)) fieldUsed(field);
  }
}

// When the element came on screen, once it has stayed long enough to be read; 0 before that.
function onScreenSince(el: Element, now: number): number {
  const { top, bottom, height } = el.getBoundingClientRect();
  const screen = window.innerHeight;
  if (height === 0 || Math.min(bottom, screen) - Math.max(top, 0) < Math.min(height, screen) / 2) {
    page.since.delete(el);
    return 0;
  }
  const since = page.since.get(el) ?? now;
  page.since.set(el, since);
  return now - since >= STAY_MS ? since : 0;
}

function look(): void {
  if (document.visibilityState !== "visible") return;
  const now = Date.now();
  let newest = 0;
  for (const part of document.querySelectorAll(PARTS)) {
    const since = onScreenSince(part, now);
    if (!since) continue;
    page.seen.add(nameOf(part));
    if (since < newest) continue;
    newest = since;
    page.section = nameOf(part);
  }
  // Nothing goes out for a page that was only loaded.
  if (page.acted) for (const section of page.seen) once(`section_seen ${page.path} ${section}`, "section_seen", { section });

  if (!page.asked) return;
  const { calc, at } = page.asked;
  const answer = document.querySelector(`[data-visit-calc="${calc}"] [data-visit-answer], [data-visit-answer="${calc}"]`);
  if (!answer || !onScreenSince(answer, now) || now - at < STAY_MS) return;
  page.asked = undefined;
  once(`result_seen ${page.path} ${calc}`, "result_seen", { calc_type: calc, seconds_bucket: secondsBucket() });
}

// Hidden is not left: a phone changes the app, the terms open in a new tab. The last one of a page view counts.
function leave(more: Params = {}): void {
  const now = `${page.stage} ${page.section} ${page.field} ${secondsBucket()}`;
  if (page.left === now) return;
  page.left = now;
  send?.("page_leave", { stage: page.stage, last_section: page.section, last_field: page.field, seconds_bucket: secondsBucket(), ...more });
}

function onVisibility(): void {
  if (document.visibilityState === "visible") {
    page.shownAt = Date.now();
    // Back from the link: another site's tab was closed, or Back brought this page up as it was.
    if (page.stage === "moved_on") page.stage = page.before;
    return;
  }
  if (page.shownAt) page.spent += Date.now() - page.shownAt;
  page.shownAt = 0;
  page.since = new WeakMap();
  leave();
}

export function visitPage(path: string): void {
  if (page.path === path) return;
  if (page.path) {
    reach("moved_on");
    // The address bar shows the next page by now.
    leave({ page_location: location.origin + page.path });
    page = opened(path);
  }
  // The first page keeps what is already noted: on some sites a calculator tells of an early entry before this runs.
  page.path = path;
  if (document.visibilityState === "visible") page.shownAt = Date.now();
}

export function startVisitEvents(sender: (name: VisitEvent, params: Params) => void): void {
  // In another site's frame, "on screen" would be measured against the frame.
  if (send || window.parent !== window) return;
  // view_id: without it two visits to one address in a session cannot be told apart.
  send = (name, params) => sender(name, { view_id: page.view, ...params });
  for (const type of ["pointerdown", "pointerup", "wheel", "keydown", "input", "click"]) {
    document.addEventListener(type, onAction, { capture: true, passive: true });
  }
  document.addEventListener("visibilitychange", onVisibility);
  setInterval(look, LOOK_MS);
}

// For a page that loads itself again after the visitor's data was cleared.
export function muteVisitEvents(): void {
  send = () => {};
}

// calc: for an answer that is its own page, where no box of this view has named the calculator yet.
export function noteEvent(name: string, calc?: string): void {
  if (name === "calc_input_start") reach("typed");
  if (name !== "calculator_complete") return;
  reach("answered");
  page.asked = { calc: calc ?? page.calc, at: Date.now() };
}

export function calcBlocked(reason: BlockReason, field: string): void {
  reach("blocked");
  once(`calc_blocked ${page.path} ${page.calc} ${reason} ${field}`, "calc_blocked", { calc_type: page.calc, reason, field });
}
