import { existsSync, readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SCREEN = 800;
const TYPED = "60614 Implant 3940";

class El {
  value = TYPED;
  textContent = TYPED;
  protocol = "https:";
  host = "site.test";
  pathname = "/other";
  target = "";
  constructor(
    readonly tag: string,
    readonly attrs: Record<string, string> = {},
    readonly parent: El | null = null,
    public top = 0,
    public height = 100,
  ) {}
  get id() {
    return this.attrs.id ?? "";
  }
  getAttribute(name: string) {
    return this.attrs[name] ?? null;
  }
  getBoundingClientRect() {
    return { top: this.top, bottom: this.top + this.height, height: this.height };
  }
  private fits(simple: string): boolean {
    const [, tag, attributes] = /^([a-z0-9]*)((?:\[[^\]]+\])*)$/.exec(simple)!;
    if (tag && tag !== this.tag) return false;
    return [...attributes!.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)].every(([, name, value]) =>
      value === undefined ? name! in this.attrs : this.attrs[name!] === value,
    );
  }
  matches(selector: string): boolean {
    return selector.split(",").some((one) => {
      const [self, ...above] = one.trim().split(/\s+/).reverse() as [string, ...string[]];
      return this.fits(self) && above.every((s) => this.parent?.closest(s));
    });
  }
  closest(selector: string): El | null {
    return this.matches(selector) ? this : (this.parent?.closest(selector) ?? null);
  }
}

type Sent = [string, Record<string, unknown>];
let sent: Sent[];
let views: unknown[];
let dom: El[];
let visibility: "visible" | "hidden";
let selected: boolean;
let listeners: Map<string, (e: unknown) => void>;
let visit: typeof import("@/lib/visit-events");

const of = (name: string) => sent.filter(([n]) => n === name).map(([, params]) => params);
const act = (type: string, target: El, more: object = {}) =>
  listeners.get(type)!({ type, target, isTrusted: true, clientX: 10, clientY: 10, ...more });
const press = (target: El, more: object = {}) => {
  act("pointerdown", target, more);
  act("pointerup", target, more);
  act("click", target, more);
};
const wait = (ms: number) => vi.advanceTimersByTime(ms);
function turn(to: "visible" | "hidden") {
  visibility = to;
  listeners.get("visibilitychange")!({});
}

let calc: El, box: El, answer: El, size: El, place: El, months: El, example: El, button: El, prices: El, text: El;

async function open(inFrame = false) {
  vi.resetModules();
  sent = [];
  views = [];
  visibility = "visible";
  selected = false;
  listeners = new Map();
  dom = [];
  const add = (tag: string, attrs: Record<string, string>, parent: El | null, top?: number, height?: number) => {
    const el = new El(tag, attrs, parent, top, height);
    dom.push(el);
    return el;
  };
  const field = (name: string) => add("input", {}, add("div", { "data-visit-field": name }, calc));
  calc = add("div", { "data-visit-calc": "price_finder" }, null);
  box = add("div", { "data-visit-section": "answer" }, calc, 100);
  answer = add("p", { "data-visit-answer": "" }, box, 120, 40);
  example = add("button", { "data-visit-field": "example" }, calc);
  size = field("size");
  place = field("place");
  months = field("months");
  button = add("button", {}, calc);
  prices = add("section", { id: "prices" }, null, 2000, 600);
  text = add("p", {}, prices);

  const win: Record<string, unknown> = { innerHeight: SCREEN, getSelection: () => ({ isCollapsed: !selected }) };
  win.parent = inFrame ? {} : win;
  vi.stubGlobal("window", win);
  vi.stubGlobal("location", { host: "site.test", origin: "https://site.test", pathname: "/here", search: `?q=${TYPED}`, hash: "#prices" });
  vi.stubGlobal("document", {
    get visibilityState() {
      return visibility;
    },
    addEventListener: (type: string, fn: (e: unknown) => void) => listeners.set(type, fn),
    querySelectorAll: (s: string) => dom.filter((el) => el.matches(s)),
    querySelector: (s: string) => dom.find((el) => el.matches(s)) ?? null,
  });
  visit = await import("@/lib/visit-events");
  visit.startVisitEvents((name, { view_id, ...params }) => {
    views.push(view_id);
    sent.push([name, params]);
  });
  visit.visitPage("/here");
}

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-26T12:00:00Z"));
  await open();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("a page that was only opened", () => {
  it("sends nothing, however long it stays open, and one page_leave when it is hidden", () => {
    wait(2000);
    expect(sent).toEqual([]);
    turn("hidden");
    expect(sent).toEqual([["page_leave", { stage: "landed", last_section: "answer", last_field: "none", seconds_bucket: "under_3" }]]);
  });

  it("sends nothing from inside another site's frame", async () => {
    await open(true);
    expect(listeners.size).toBe(0);
    wait(5000);
    expect(sent).toEqual([]);
  });

  it("sends nothing any more once the site is about to load itself again", () => {
    press(size);
    sent = [];
    visit.muteVisitEvents();
    press(place);
    visit.noteEvent("calculator_complete");
    wait(5000);
    turn("hidden");
    expect(sent).toEqual([]);
  });
});

describe("calc_field: which box a visitor uses, by its fixed name", () => {
  it("counts each box once, with its place in the form", () => {
    press(place);
    press(size);
    press(place);
    act("keydown", size, { key: "4" });
    expect(of("calc_field")).toEqual([
      { calc_type: "price_finder", field: "place", field_order: 2 },
      { calc_type: "price_finder", field: "size", field_order: 1 },
    ]);
  });

  it("counts several boxes that share a name as one", () => {
    const twin = new El("input", {}, new El("div", { "data-visit-field": "size" }, calc));
    dom.push(twin.parent!, twin);
    press(twin);
    press(size);
    press(months);
    expect(of("calc_field").map((p) => [p.field, p.field_order])).toEqual([["size", 1], ["months", 3]]);
  });

  it("does not count what a script or the browser puts in a field, nor a Tab that passes through it", () => {
    act("click", size, { isTrusted: false });
    act("input", size);
    act("input", size, { isTrusted: false });
    act("keydown", size, { key: "Tab" });
    turn("hidden");
    expect(sent.map(([name]) => name)).toEqual(["page_leave"]);
    expect(of("page_leave")[0]).toMatchObject({ stage: "landed", last_field: "none" });
  });

  it("counts a slider that was dragged, which sends no click, but not a scroll that starts on a box", () => {
    act("pointerdown", months);
    expect(of("calc_field")).toEqual([]);
    act("input", months);
    expect(of("calc_field")).toEqual([{ calc_type: "price_finder", field: "months", field_order: 3 }]);
  });

  it("counts a list set from the phone keyboard's arrows, which has focus and no press", () => {
    press(size);
    Object.assign(document, { activeElement: months });
    act("input", months);
    expect(of("calc_field").map((p) => p.field)).toEqual(["size", "months"]);
  });

  it("counts a box again on another page", () => {
    press(size);
    visit.visitPage("/other");
    press(size);
    expect(of("calc_field")).toHaveLength(2);
  });

  it("does not take a press on the words beside a box for its use", () => {
    press(new El("p", {}, size.parent));
    expect(of("calc_field")).toEqual([]);
    press(new El("span", {}, new El("label", {}, size.parent)));
    expect(of("calc_field").map((p) => p.field)).toEqual(["size"]);
  });

  it("does not take a link inside a box for its use", () => {
    press(new El("a", { href: "/terms" }, size.parent));
    expect(of("calc_field")).toEqual([]);
  });

  it("an example press is that and nothing else: the visitor has not begun", () => {
    press(example);
    wait(5000);
    turn("hidden");
    expect(sent.map(([name]) => name).sort()).toEqual(["calc_field", "page_leave", "section_seen"]);
    expect(of("calc_field")).toEqual([{ calc_type: "price_finder", field: "example", field_order: 0 }]);
    expect(of("page_leave")[0]).toMatchObject({ stage: "landed", last_field: "example" });
  });
});

describe("calc_blocked: the button was pressed and no answer came", () => {
  it("names the reason and the box, once for each", () => {
    press(button);
    visit.calcBlocked("terms", "terms");
    visit.calcBlocked("terms", "terms");
    visit.calcBlocked("missing", "place");
    expect(of("calc_blocked")).toEqual([
      { calc_type: "price_finder", reason: "terms", field: "terms" },
      { calc_type: "price_finder", reason: "missing", field: "place" },
    ]);
  });
});

describe("result_seen: the answer a visitor asked for stood on the screen", () => {
  it("is not sent for a figure that was there before anything was asked", () => {
    press(text);
    wait(10_000);
    expect(of("result_seen")).toEqual([]);
  });

  it("counts one second from the answer, not from the page, once", () => {
    wait(20_000);
    press(size);
    visit.noteEvent("calculator_complete");
    wait(500);
    expect(of("result_seen")).toEqual([]);
    wait(1000);
    expect(of("result_seen")).toEqual([{ calc_type: "price_finder", seconds_bucket: "10_to_30" }]);
    visit.noteEvent("calculator_complete");
    wait(5000);
    expect(of("result_seen")).toHaveLength(1);
  });

  it("waits until the answer is scrolled to, and names the calculator that gave it", () => {
    answer.top = 1500;
    press(size);
    visit.noteEvent("calculator_complete");
    act("pointerdown", new El("div", { "data-visit-calc": "another" }));
    wait(5000);
    expect(of("result_seen")).toEqual([]);
    answer.top = 300;
    wait(2000);
    expect(of("result_seen")).toEqual([{ calc_type: "price_finder", seconds_bucket: "3_to_10" }]);
  });

  it("takes the calculator's name from a page that is itself the answer", () => {
    visit.noteEvent("calculator_complete", "price_finder");
    wait(2000);
    expect(of("result_seen")).toHaveLength(1);
  });

  it("finds an answer that stands outside its calculator by the calculator's name", () => {
    dom.splice(dom.indexOf(answer), 1, new El("p", { "data-visit-answer": "price_finder" }, null, 300, 40));
    press(size);
    visit.noteEvent("calculator_complete");
    wait(2000);
    expect(of("result_seen")).toHaveLength(1);
  });
});

describe("section_seen: a part of the page stood on the screen for a second", () => {
  it("goes out only after the visitor did something, once for each part", () => {
    wait(3000);
    expect(of("section_seen")).toEqual([]);
    act("wheel", text);
    wait(500);
    expect(of("section_seen")).toEqual([{ section: "answer" }]);
    prices.top = 100;
    wait(500);
    expect(of("section_seen")).toHaveLength(1);
    wait(10_000);
    expect(of("section_seen")).toEqual([{ section: "answer" }, { section: "prices" }]);
  });

  it("does not count a part that passes by, or of which less than half was shown", () => {
    act("wheel", text);
    prices.top = 100;
    wait(500);
    prices.top = 700;
    wait(5000);
    expect(of("section_seen")).toEqual([{ section: "answer" }]);
  });

  it("counts a part taller than the screen when it fills half of it", () => {
    act("wheel", text);
    prices.top = 390;
    prices.height = 5000;
    wait(2000);
    expect(of("section_seen")).toContainEqual({ section: "prices" });
  });

  it("does not take the time a page was hidden for time on the screen", () => {
    act("wheel", text);
    wait(400);
    turn("hidden");
    wait(60_000);
    turn("visible");
    wait(600);
    expect(of("section_seen")).toEqual([]);
    wait(1000);
    expect(of("section_seen")).toEqual([{ section: "answer" }]);
  });

  it("does not count the parts again when the visitor comes back to the page", () => {
    const look = () => {
      act("wheel", text);
      wait(3000);
    };
    look();
    visit.visitPage("/other");
    look();
    visit.visitPage("/here");
    look();
    expect(of("section_seen")).toEqual([{ section: "answer" }, { section: "answer" }]);
  });
});

describe("page_leave: where a visitor stopped on a page", () => {
  const stageAfter = (...steps: (() => void)[]) => {
    for (const step of steps) step();
    turn("hidden");
    return of("page_leave").at(-1)!.stage;
  };
  const used = () => press(size);
  const blocked = () => visit.calcBlocked("terms", "terms");
  const answered = () => visit.noteEvent("calculator_complete");
  const link = (more: Partial<El>) => () => press(Object.assign(new El("a", { href: "x" }), more));

  it("a box was used", () => expect(stageAfter(used)).toBe("typed"));
  it("blocked after an answer", () => expect(stageAfter(used, answered, blocked)).toBe("blocked"));
  it("answered after a block", () => expect(stageAfter(used, blocked, answered)).toBe("answered"));
  it("a box used after the answer changes nothing", () => expect(stageAfter(used, answered, used)).toBe("answered"));
  it("a link to another page", () => expect(stageAfter(used, answered, link({}), blocked)).toBe("moved_on"));
  it("a link to another site", () => expect(stageAfter(link({ host: "gov.test", target: "_blank" }))).toBe("moved_on"));
  it("not a jump within the page", () => expect(stageAfter(link({ pathname: "/here" }))).toBe("landed"));
  it("not the terms in a new tab", () => expect(stageAfter(used, link({ target: "_blank" }))).toBe("typed"));
  it("not an e-mail address", () => expect(stageAfter(link({ protocol: "mailto:", host: "" }))).toBe("landed"));

  it("not a page of this site opened aside by a modifier key or saved as a file", () => {
    for (const key of ["ctrlKey", "metaKey", "shiftKey"]) press(new El("a", { href: "x" }), { [key]: true });
    press(new El("a", { href: "x", download: "" }));
    expect(stageAfter(used)).toBe("typed");
  });

  it("carries one id for each view of a page", () => {
    press(size);
    visit.visitPage("/other");
    visit.visitPage("/here");
    turn("hidden");
    const [field, first, second, third] = views;
    expect(first).toBe(field);
    expect(new Set([first, second, third]).size).toBe(3);
  });

  it("keeps what a visitor typed before the module was started", async () => {
    vi.resetModules();
    const early = await import("@/lib/visit-events");
    early.noteEvent("calc_input_start");
    early.startVisitEvents((name, params) => sent.push([name, params]));
    early.visitPage("/here");
    turn("hidden");
    expect(of("page_leave").map((p) => p.stage)).toEqual(["typed"]);
  });

  it("is sent again only when something it says has changed", () => {
    press(size);
    turn("hidden");
    turn("visible");
    turn("hidden");
    turn("visible");
    turn("hidden");
    expect(of("page_leave")).toHaveLength(1);
    turn("visible");
    press(place);
    turn("hidden");
    expect(of("page_leave").map((p) => p.last_field)).toEqual(["size", "place"]);
    turn("visible");
    answered();
    turn("hidden");
    turn("visible");
    turn("hidden");
    expect(of("page_leave").map((p) => p.stage)).toEqual(["typed", "typed", "answered"]);
  });

  it("a visitor who comes back from a link is on this page again", () => {
    const stops = () => of("page_leave").map((p) => `${p.stage} ${p.last_field}`);
    const toSource = link({ host: "gov.test", target: "_blank" });
    press(size);
    toSource();
    toSource();
    turn("hidden");
    turn("visible");
    press(place);
    blocked();
    turn("hidden");
    expect(stops()).toEqual(["moved_on size", "blocked place"]);
    turn("visible");
    link({})();
    visit.visitPage("/other");
    expect(stops().at(-1)).toBe("moved_on place");
  });

  it("an answer that was put back, by Back or from what was saved, is not an answer of this visit", () => {
    press(size);
    answered();
    visit.visitPage("/other");
    visit.visitPage("/here");
    visit.noteEvent("state_restored");
    wait(5000);
    turn("hidden");
    expect(of("page_leave").map((p) => p.stage)).toEqual(["moved_on", "moved_on", "landed"]);
    expect(of("result_seen")).toEqual([]);
  });

  it("closes the page before when another one opens in the same document, under that page's own address", () => {
    press(size);
    wait(40_000);
    visit.visitPage("/other");
    wait(500);
    turn("hidden");
    expect(of("page_leave")).toEqual([
      { stage: "moved_on", last_section: "answer", last_field: "size", seconds_bucket: "30_to_60", page_location: "https://site.test/here" },
      { stage: "landed", last_section: "none", last_field: "none", seconds_bucket: "under_3" },
    ]);
  });

  it("never carries what stands after the path in the address bar", () => {
    press(size);
    visit.visitPage("/other");
    turn("hidden");
    expect(of("page_leave")).toHaveLength(2);
    expect(JSON.stringify(sent)).not.toMatch(/[?#]/);
  });

  it("names the last box, the last part and the seconds the page was in sight", () => {
    press(size);
    press(place);
    wait(12_000);
    turn("hidden");
    wait(600_000);
    turn("visible");
    prices.top = 100;
    box.top = -900;
    wait(5000);
    answered();
    turn("hidden");
    expect(of("page_leave").at(-1)).toEqual({ stage: "answered", last_section: "prices", last_field: "place", seconds_bucket: "10_to_30" });
  });

  it("goes back to the part that is still on screen when a later one has left it", () => {
    box.height = 700;
    wait(2000);
    prices.top = 300;
    wait(2000);
    prices.top = 2000;
    wait(1000);
    turn("hidden");
    expect(of("page_leave")[0]!.last_section).toBe("answer");
  });
});

describe("dead_tap: three taps on something that does nothing", () => {
  it("is sent once for the part and the kind of thing", () => {
    for (let i = 0; i < 6; i++) press(text);
    expect(of("dead_tap")).toEqual([{ section: "prices", kind: "text" }]);
    const cell = new El("td", {}, new El("table", {}, prices));
    for (let i = 0; i < 3; i++) press(cell);
    const drawing = new El("path", {}, new El("svg"));
    for (let i = 0; i < 3; i++) press(drawing);
    expect(of("dead_tap").slice(1)).toEqual([{ section: "prices", kind: "table" }, { section: "none", kind: "image" }]);
  });

  it("is sent on a phone that gives no click for plain text, and not for the other mouse button", () => {
    for (let i = 0; i < 3; i++) act("pointerup", text, { button: 2 });
    expect(of("dead_tap")).toEqual([]);
    for (let i = 0; i < 3; i++) act("pointerup", text);
    expect(of("dead_tap")).toEqual([{ section: "prices", kind: "text" }]);
  });

  it("is not sent for buttons, slow taps, taps apart, or a triple click that selects words", () => {
    for (let i = 0; i < 5; i++) press(button);
    for (let i = 0; i < 5; i++) {
      press(text);
      wait(1500);
    }
    for (let i = 0; i < 5; i++) press(text, { clientX: 10 + 40 * i });
    wait(5000);
    selected = true;
    for (let i = 0; i < 5; i++) press(text);
    expect(of("dead_tap")).toEqual([]);
  });
});

describe("what the events may carry", () => {
  const source = readFileSync(existsSync("src/lib/visit-events.ts") ? "src/lib/visit-events.ts" : "lib/visit-events.ts", "utf8");

  it("never what a visitor typed, in any event of a whole visit", () => {
    press(size);
    act("keydown", size, { key: "7" });
    act("input", size);
    press(button);
    visit.calcBlocked("unmatched", "place");
    visit.noteEvent("calc_input_start");
    visit.noteEvent("calculator_complete");
    wait(5000);
    prices.top = 0;
    wait(5000);
    for (let i = 0; i < 3; i++) press(text);
    turn("hidden");
    expect(new Set(sent.map(([name]) => name))).toEqual(
      new Set(["calc_field", "calc_blocked", "result_seen", "section_seen", "dead_tap", "page_leave"]),
    );
    const fixed = /^(?:price_finder|size|place|answer|prices|none|text|unmatched|answered|under_3|3_to_10|10_to_30|1)$/;
    for (const [, params] of sent) for (const value of Object.values(params)) expect(String(value)).toMatch(fixed);
  });

  it("reads no field value and no words of the page", () => {
    expect(source).not.toMatch(/\.(?:value|textContent|innerText|innerHTML|outerHTML|labels?|placeholder|checked|search|href|hash)\b/);
    expect(source).not.toMatch(/toString\(|FormData|localStorage|sessionStorage|cookie/);
  });

  it("holds nothing of this site, so that another one can copy the file", () => {
    expect(source).not.toMatch(/^import /m);
    expect(source).not.toMatch(/dent|tooth|teeth|procedure|insur|\bzip\b|\bcity\b|state_finder/i);
  });
});
