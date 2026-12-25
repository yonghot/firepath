import { beforeEach, describe, expect, it, vi } from "vitest";

const { effects } = vi.hoisted(() => ({ effects: [] as (() => void)[] }));
vi.mock("react", () => ({
  useRef: (current: unknown) => ({ current }),
  useEffect: (run: () => void) => effects.push(run),
}));

/** The parts of a form field the hook touches: this suite runs without a DOM. */
class Field {
  events: string[] = [];
  focus = vi.fn();
  checked = false;
  defaultChecked = false;
  click = vi.fn(() => {
    this.checked = !this.checked;
  });
  #value: string;
  constructor(
    readonly id: string,
    readonly defaultValue = "",
    readonly type = "text",
    readonly name = "",
  ) {
    this.#value = defaultValue;
  }
  get value() {
    return this.#value;
  }
  set value(v: string) {
    this.#value = v;
  }
  dispatchEvent(event: Event) {
    this.events.push(event.type);
  }
}

const page = { fields: [] as Field[], activeElement: null as Field | null, pathname: "/" };
/** React renders while the old page is still there, swaps the nodes, then runs the effects (twice in development). */
const open = async (next: Field[], pathname = page.pathname) => {
  const { useEarlyInput: render } = await import("@/hooks/use-early-input");
  render({ current: { querySelectorAll: () => page.fields } as unknown as HTMLElement });
  Object.assign(page, { fields: next, activeElement: null, pathname });
  const [run] = effects.splice(0);
  run!();
  run!();
  await Promise.resolve();
};

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("HTMLSelectElement", class {});
  vi.stubGlobal("location", page);
  vi.stubGlobal("document", {
    querySelectorAll: () => page.fields,
    get activeElement() {
      return page.activeElement;
    },
  });
  return () => vi.unstubAllGlobals();
});

describe("entries made before the script has loaded", () => {
  const serve = (...fields: Field[]) => Object.assign(page, { fields, activeElement: fields.at(-1)!, pathname: "/financing" });

  it("move once, with the cursor, to a rebuilt page whose generated ids differ", async () => {
    serve(new Field("_R_lav5ttb_-principal", "4500"), new Field("_R_lav5ttb_-apr", "12"));
    page.fields[1]!.value = "9.9";
    const rebuilt = [new Field("_r_0_-principal", "4500"), new Field("_r_0_-apr", "12")];
    await open(rebuilt);
    expect(rebuilt.map((f) => f.value)).toEqual(["4500", "9.9"]);
    expect(rebuilt.map((f) => f.events)).toEqual([[], ["input"]]);
    expect(rebuilt.map((f) => f.focus.mock.calls.length)).toEqual([0, 1]);
  });

  it("tick the same box again, and only a box that can be told apart by its id or name", async () => {
    serve(new Field("terms", "", "checkbox"), new Field("", "", "checkbox"));
    for (const f of page.fields) f.checked = true;
    const rebuilt = [new Field("terms", "", "checkbox"), new Field("", "", "checkbox")];
    await open(rebuilt);
    expect(rebuilt.map((f) => f.checked)).toEqual([true, false]);
  });

  it("stay on the page the visitor leaves through a link", async () => {
    serve(new Field("terms", "", "checkbox"), new Field("cost", "2500"));
    page.fields[0]!.checked = true;
    page.fields[1]!.value = "900";
    const other = [new Field("terms", "", "checkbox"), new Field("cost", "2500")];
    await open(other, "/dental-benefits-year-end");
    expect([other[0]!.checked, other[1]!.value]).toEqual([false, "2500"]);
  });

  it("are not repeated on a page opened after the first one", async () => {
    serve(new Field("cost", "2500"));
    await open([new Field("cost", "2500")]);
    page.fields[0]!.value = "900";
    const other = [new Field("cost", "2500")];
    await open(other);
    expect(other[0]!.value).toBe("2500");
  });
});
