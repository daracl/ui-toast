// 기본 동작 · 수명주기
import { Toast } from "../src/Toast";

const hidden = () => document.getElementById("daraclToastHidden");
const wrapperOf = (toast: Toast) => (toast as unknown as { toastWrapperElement: HTMLElement }).toastWrapperElement;

describe("Toast", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    document.body.innerHTML = "";
  });

  it("문자열 · 객체 · 배열 items 를 표시한다", () => {
    const w = wrapperOf(Toast.create({ items: ["a", { text: "b", title: "t", style: "danger" }], style: "info", position: { vertical: "top", horizontal: "left" } }));
    expect(w.classList.contains("dt-top")).toBe(true);
    expect(w.classList.contains("dt-left")).toBe(true);
    const items = w.querySelectorAll(".daracl-toast");
    expect(items).toHaveLength(2);
    // vertical: top 은 새 항목을 위에 넣는다.
    expect(items[0].className).toBe("daracl-toast dt-danger dt-header");
    expect(items[0].querySelector(".dt-header")!.textContent).toBe("t");
    expect(items[1].className).toBe("daracl-toast dt-info");
    expect(wrapperOf(Toast.create("문자열")).querySelector(".dt-content")!.textContent).toBe("문자열");
  });

  it("duration 뒤에 닫히고, 마지막 항목이 닫히면 wrapper 를 지운다", () => {
    const w = wrapperOf(Toast.create({ items: "a", duration: 2 }));
    expect(hidden()!.contains(w)).toBe(true);
    jest.advanceTimersByTime(1999);
    expect(w.querySelector(".daracl-toast")!.classList.contains("hide")).toBe(false);
    jest.advanceTimersByTime(1);
    expect(hidden()!.contains(w)).toBe(false);
    // 지연 제거 타이머가 예외 없이 끝난다.
    expect(() => jest.advanceTimersByTime(1000)).not.toThrow();
  });

  it("keepInstance 는 wrapper 를 유지하고 show 로 다시 쓸 수 있다", () => {
    const toast = Toast.create({ items: "a", duration: 1, keepInstance: true });
    const w = wrapperOf(toast);
    jest.advanceTimersByTime(1600);
    expect(hidden()!.contains(w)).toBe(true);
    expect(w.querySelectorAll(".daracl-toast")).toHaveLength(0);
    toast.show("b");
    expect(w.querySelectorAll(".daracl-toast")).toHaveLength(1);
  });

  it("hideCallback 이 false 를 반환하면 닫지 않고, 닫기 버튼은 항상 닫는다", () => {
    const hideCallback = jest.fn(() => false);
    const w = wrapperOf(Toast.create({ items: "a", duration: 1, keepInstance: true, hideCallback }));
    const item = w.querySelector(".daracl-toast")!;
    jest.advanceTimersByTime(1000);
    expect(hideCallback).toHaveBeenCalledTimes(1);
    expect(item.classList.contains("hide")).toBe(false);
    item.querySelector<HTMLElement>(".dt-close")!.click();
    expect(item.classList.contains("hide")).toBe(true);
  });

  it("같은 항목을 두 번 닫아도 개수가 어긋나지 않는다", () => {
    const toast = Toast.create({ items: ["a", "b"], duration: 10 });
    const w = wrapperOf(toast);
    const first = w.querySelector<HTMLElement>(".daracl-toast")!;
    toast.hide(first, true);
    toast.hide(first, true);
    // 두 번째 항목이 남아 있으므로 wrapper 는 유지된다.
    expect(hidden()!.contains(w)).toBe(true);
  });

  it("destroy 는 여러 번 호출해도 되고 남은 타이머를 정리한다", () => {
    const hideCallback = jest.fn();
    const toast = Toast.create({ items: ["a", "b"], duration: 5, hideCallback });
    toast.destroy();
    expect(() => toast.destroy()).not.toThrow();
    jest.advanceTimersByTime(10000);
    expect(hideCallback).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("빈 옵션으로 만든 인스턴스의 메서드는 예외를 내지 않는다", () => {
    const toast = new Toast("");
    expect(() => {
      toast.show("a");
      toast.destroy();
    }).not.toThrow();
  });

  it("enableProgress 는 duration 을 animation 시간으로 쓴다", () => {
    const w = wrapperOf(Toast.create({ items: "a", duration: 7, enableProgress: true }));
    const bar = w.querySelector<HTMLElement>(".dt-progress-bar")!;
    expect(bar.style.animationDuration).toBe("7s");
    // keyframes 이름은 SCSS(daraclProgressAnimation)가 정한다. inline 으로 덮어쓰지 않는다.
    expect(bar.style.animationName).toBe("");
  });
});
