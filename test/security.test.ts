// 보안 테스트 : HTML / 속성 / class 주입 방어
// 공격 페이로드는 jsdom 안에서만 사용한다. jsdom 은 스크립트 · 이미지 리소스를 로드하지 않으므로 DOM 결과(남은 요소 · 속성)로 판정한다.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Toast } from "../src/Toast";

const PAYLOADS = [
  '<img src=x onerror="window.__xss=1">',
  "<script>window.__xss=1</script>",
  '<svg onload="window.__xss=1"></svg>',
  '<a href="javascript:window.__xss=1">x</a>',
  '<iframe src="javascript:window.__xss=1"></iframe>',
  '<div style="background:url(javascript:alert(1))">s</div>',
  '<form action="https://evil.example"><input name="p"></form>',
  "<!--<img src=x onerror=alert(1)>-->",
  "<<img src=x onerror=alert(1)//<",
  '<details open ontoggle="window.__xss=1">',
  '<a href=" jav&#x09;ascript:alert(1)">t</a>',
];

/** 위험한 요소 / 속성이 남아 있는지 검사 */
function assertSafe(root: Element) {
  expect(root.querySelector("script, iframe, svg, math, form, input, object, embed, style")).toBeNull();
  root.querySelectorAll("*").forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      expect(attr.name.toLowerCase().startsWith("on")).toBe(false);
      if (attr.name === "href" || attr.name === "src") {
        expect(attr.value.replace(/[\s\u0000-\u001f]/g, "").toLowerCase().startsWith("javascript:")).toBe(false); // eslint-disable-line no-control-regex
      }
      if (attr.name === "style") {
        expect(/url\s*\(/i.test(attr.value)).toBe(false);
      }
    });
  });
}

const wrapperOf = (toast: Toast) => (toast as unknown as { toastWrapperElement: HTMLElement }).toastWrapperElement;

describe("XSS / HTML Injection", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    (window as any).__xss = undefined;
  });
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    document.body.innerHTML = "";
    expect((window as any).__xss).toBeUndefined();
  });

  it.each(PAYLOADS)("text 는 기본으로 sanitize 된다 : %s", (payload) => {
    const w = wrapperOf(Toast.create({ items: [payload, { text: payload }] }));
    expect(w.querySelectorAll(".daracl-toast")).toHaveLength(2);
    assertSafe(w);
  });

  it.each(PAYLOADS)("title 은 기본으로 sanitize 된다 : %s", (payload) => {
    const w = wrapperOf(Toast.create({ items: [{ title: payload, text: "x" }] }));
    assertSafe(w);
  });

  it("서식 HTML 은 유지된다 (README 예제의 <br/> 호환)", () => {
    const w = wrapperOf(Toast.create({ items: [{ title: "<b>제목</b>", text: '한글 <br/>둘째 줄 <a href="https://example.com" target="_blank">링크</a>' }] }));
    expect(w.querySelector(".dt-header b")!.textContent).toBe("제목");
    expect(w.querySelector(".dt-content br")).not.toBeNull();
    expect(w.querySelector(".dt-content a")!.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it.each(['red;"><img src=x onerror="window.__xss=1">', "red\" onmouseover=\"window.__xss=1", "red;background:url(https://evil.example/x)"])("textColor 로 속성 · 요소 · 다른 선언을 넣을 수 없다 : %s", (textColor) => {
    const w = wrapperOf(Toast.create({ textColor, items: [{ title: "t", text: "x" }, { text: "y", textColor }] }));
    assertSafe(w);
    expect(w.querySelector("img")).toBeNull();
    w.querySelectorAll<HTMLElement>(".dt-header, .dt-content").forEach((el) => {
      expect(el.style.backgroundImage).toBe("");
      expect(Array.from(el.attributes).map((a) => a.name).sort()).toEqual(["class", "style"].filter((n) => el.hasAttribute(n)));
    });
  });

  it("올바른 textColor 는 적용된다", () => {
    const w = wrapperOf(Toast.create({ textColor: "rgb(255, 0, 0)", items: "x" }));
    expect(w.querySelector<HTMLElement>(".dt-content")!.style.color).toBe("rgb(255, 0, 0)");
  });

  it("duration 으로 속성 · 요소를 넣을 수 없다", () => {
    const duration = '3s;"></div><img src=x onerror="window.__xss=1">' as unknown as number;
    const w = wrapperOf(Toast.create({ duration, enableProgress: true, items: "x" }));
    assertSafe(w);
    expect(w.querySelector("img")).toBeNull();
    expect(w.querySelector<HTMLElement>(".dt-progress-bar")!.style.animationDuration).toBe("3s");
  });

  it.each(["constructor", "__proto__", "toString", 'info" onclick="x'])("style · position 은 허용 목록만 class 로 쓴다 : %s", (key) => {
    const w = wrapperOf(Toast.create({ style: key as any, position: { vertical: key as any, horizontal: key as any }, items: [{ text: "x", style: key as any }] }));
    expect(w.className).toMatch(/^daracl-toast-wrapper dt-right dt-top dt-\d+$/);
    expect(w.querySelector(".daracl-toast")!.className).toBe("daracl-toast dt-success");
  });

  it("text 의 .dt-close 가 닫기 동작을 가로채지 못한다", () => {
    const w = wrapperOf(Toast.create({ keepInstance: true, items: '<span class="dt-close">가짜</span>' }));
    const item = w.querySelector(".daracl-toast")!;
    w.querySelector<HTMLElement>(".dt-content .dt-close")!.click();
    expect(item.classList.contains("hide")).toBe(false);
    w.querySelector<HTMLElement>(".daracl-toast > .dt-close")!.click();
    expect(item.classList.contains("hide")).toBe(true);
  });

  it("sanitize: false 는 이전 동작(그대로 삽입)이다", () => {
    const w = wrapperOf(Toast.create({ sanitize: false, items: '<button class="t">b</button>' }));
    expect(w.querySelector(".dt-content button.t")).not.toBeNull();
  });

  it("sanitize 함수는 title · text 에 적용되고, Node 를 반환하면 그대로 추가한다", () => {
    const sanitize = jest.fn((html: string) => html.replace(/</g, "&lt;"));
    const w = wrapperOf(Toast.create({ sanitize, items: [{ title: "<i>t</i>", text: "<b>c</b>" }] }));
    expect(sanitize).toHaveBeenCalledTimes(2);
    expect(w.querySelector("i, b")).toBeNull();
    expect(w.querySelector(".dt-content")!.textContent).toBe("<b>c</b>");

    const w2 = wrapperOf(Toast.create({
      sanitize: (html) => {
        const span = document.createElement("span");
        span.textContent = html;
        return span;
      },
      items: "<b>c</b>",
    }));
    expect(w2.querySelector(".dt-content span")!.textContent).toBe("<b>c</b>");
  });

  it("Node 로 전달한 text 는 그대로 추가된다 (문자열 파싱 없음)", () => {
    const w = wrapperOf(Toast.create({ items: [{ text: document.createTextNode("<img src=x onerror=alert(1)>") }] }));
    expect(w.querySelector(".dt-content")!.textContent).toBe("<img src=x onerror=alert(1)>");
    expect(w.querySelector("img")).toBeNull();
  });
});

describe("src 위험 API 사용 금지", () => {
  const code = readFileSync(join(__dirname, "../src/Toast.ts"), "utf8");

  it("innerHTML / outerHTML / document.write / eval / new Function 을 쓰지 않는다", () => {
    expect(code).not.toMatch(/\.(innerHTML|outerHTML)\s*=/);
    expect(code).not.toMatch(/document\.write(ln)?\s*\(/);
    expect(code).not.toMatch(/\beval\s*\(/);
    expect(code).not.toMatch(/new\s+Function\s*\(/);
  });

  it("insertAdjacentHTML 은 appendHtml(신뢰 경계) 안에서만 쓴다", () => {
    const start = code.indexOf("  private appendHtml(target: Element, value: unknown) {");
    const end = code.indexOf("\n  }\n", start);
    expect(start).toBeGreaterThan(-1);
    const total = (code.match(/insertAdjacentHTML\(/g) || []).length;
    const inAppend = (code.slice(start, end).match(/insertAdjacentHTML\(/g) || []).length;
    expect(total).toBeGreaterThan(0);
    expect(inAppend).toBe(total);
  });
});
