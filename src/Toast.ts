import type { ToastItem, ToastOptions } from "./types/toast";
import { isArray, isBlank, sanitizeHtml } from "@daracl/core/utils";

/* ------------------------------
 * 내부 기본값
 * ------------------------------ */
let TOAST_IDX = 0;
declare const APP_VERSION: string;

const HIDDEN_ELEMENT_ID = "daraclToastHidden";

// 사라지는 animation 뒤에 DOM 에서 지우는 시간(ms)
const REMOVE_DELAY = 500;

const styleClassMap: Record<string, string> = {
  primary: "dt-primary",
  secondary: "dt-secondary",
  info: "dt-info",
  success: "dt-success",
  warning: "dt-warning",
  danger: "dt-danger",
};

const horizontalPositionStyleClassMap: Record<string, string> = {
  left: "dt-left",
  right: "dt-right",
  center: "dt-center",
};

const verticalPositionStyleClassMap: Record<string, string> = {
  top: "dt-top",
  middle: "dt-middle",
  bottom: "dt-bottom",
};

type ResolvedOptions = Required<Omit<ToastOptions, "sanitize">> & Pick<ToastOptions, "sanitize">;

type ToastElement = HTMLElement & { timer?: number };

const defaultToastItem: Required<Omit<ToastItem, "title" | "text">> & { title: string; text: string } = {
  title: "",
  text: "",
  enableCloseButton: true,
  textColor: "#000000",
  enableProgress: true,
  duration: 3,
  style: "",
};

let defaultOptions: ResolvedOptions = {
  duration: 3,
  width: "",
  position: {
    vertical: "middle",
    horizontal: "center",
  },
  enableCloseButton: true,
  zIndex: 10000,
  style: "success",
  textColor: "#000000",
  enableProgress: false,
  items: "",
  keepInstance: false,
  hideCallback: false,
};

/* ------------------------------
 * 헬퍼 함수
 * ------------------------------ */
function toastHiddenElement(): HTMLElement {
  let hiddenElement = document.getElementById(HIDDEN_ELEMENT_ID);

  if (!hiddenElement) {
    hiddenElement = document.createElement("div");
    hiddenElement.id = HIDDEN_ELEMENT_ID;
    hiddenElement.className = "daracl-toast-hidden";
    hiddenElement.style.visibility = "visible";
    hiddenElement.style.width = "0";
    hiddenElement.style.height = "0";
    hiddenElement.style.zIndex = "1000";
    document.body.appendChild(hiddenElement);
  }

  return hiddenElement;
}

/** 허용 목록에 있는 키의 class 만 돌려준다. (constructor, __proto__ 같은 프로토타입 키를 class 로 쓰지 않는다) */
function mappedClass(map: Record<string, string>, key: unknown, fallback: string): string {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : fallback;
}

/** 유지 시간(초). 숫자가 아니거나 0 이하이면 3초 */
function toDuration(value: unknown): number {
  const duration = Number(value);
  return Number.isFinite(duration) && duration > 0 ? duration : 3;
}

/* ------------------------------
 * Toast 클래스
 * ------------------------------ */
export class Toast {
  public static VERSION = `${APP_VERSION}`;
  private options: ResolvedOptions;
  private toastWrapperElement: HTMLElement;
  private viewItemCount = 0;

  constructor(options: ToastOptions | string) {
    if (isBlank(options)) {
      return;
    }

    if (typeof options === "string") {
      options = { items: options };
    }

    this.options = Object.assign({}, defaultOptions, options);
    TOAST_IDX++;

    const wrapper = document.createElement("div");

    const position = this.options.position || defaultOptions.position;
    const horizontalClass = mappedClass(horizontalPositionStyleClassMap, position.horizontal, horizontalPositionStyleClassMap.right);
    const verticalClass = mappedClass(verticalPositionStyleClassMap, position.vertical, verticalPositionStyleClassMap.top);

    wrapper.className = `daracl-toast-wrapper ${horizontalClass} ${verticalClass} dt-${TOAST_IDX}`;

    wrapper.style.width = String(this.options.width ?? "");
    wrapper.style.zIndex = String(this.options.zIndex);

    toastHiddenElement().appendChild(wrapper);
    this.toastWrapperElement = wrapper;

    this.show(this.options.items);
  }

  static create(options: ToastOptions | string) {
    return new Toast(options);
  }

  static setOptions(options: ToastOptions) {
    defaultOptions = Object.assign({}, defaultOptions, options);
  }

  /* ------------------------------ */

  /**
   * title · text 를 sanitize 옵션에 따라 target 에 추가한다. 문자열 HTML 을 넣는 곳은 여기 하나뿐이다.
   * - 지정 안 함 / true : @daracl/core 의 sanitizeHtml (서식 태그 유지, script · on* 속성 · 위험한 URL 제거)
   * - false : 그대로 삽입 (0.0.11 이전 동작. 신뢰된 값에만 사용)
   * - function : 앱이 지정한 sanitizer (Node 를 반환하면 그대로 추가)
   */
  private appendHtml(target: Element, value: unknown) {
    if (value === undefined || value === null || value === "") return;

    if (typeof Node !== "undefined" && value instanceof Node) {
      target.appendChild(value);
      return;
    }

    const html = String(value);
    const sanitize = this.options.sanitize;

    if (typeof sanitize === "function") {
      const result = sanitize(html);
      if (typeof Node !== "undefined" && result instanceof Node) {
        target.appendChild(result);
      } else {
        target.insertAdjacentHTML("beforeend", result == null ? "" : String(result));
      }
      return;
    }

    if (sanitize === false) {
      // 신뢰 경계: 앱이 직접 만든 HTML 만 전달해야 한다. (README "HTML 보안" 참고)
      target.insertAdjacentHTML("beforeend", html);
      return;
    }

    target.appendChild(sanitizeHtml(html));
  }

  addItem(item: ToastItem) {
    if (!this.toastWrapperElement) return;

    const enableHeader = !!item.title;
    const toastElement: ToastElement = document.createElement("div");
    const styleClass = mappedClass(styleClassMap, item.style || this.options.style, styleClassMap.success);
    const textColor = item.textColor == null ? "" : String(item.textColor);
    const duration = toDuration(item.duration);

    toastElement.className = `daracl-toast ${styleClass}${enableHeader ? " dt-header" : ""}`;
    this.viewItemCount++;

    // 속성 문자열을 만들지 않는다. 색 · 시간은 style 속성(CSSOM)으로 지정해 다른 속성이나 선언을 끼워 넣을 수 없다.
    if (enableHeader) {
      const header = document.createElement("div");
      header.className = "dt-header";
      header.style.color = textColor;
      this.appendHtml(header, item.title);
      toastElement.appendChild(header);
    }

    const body = document.createElement("div");
    body.className = "dt-body";
    const content = document.createElement("div");
    content.className = "dt-content";
    content.style.color = textColor;
    this.appendHtml(content, item.text);
    body.appendChild(content);
    toastElement.appendChild(body);

    let closeButton: HTMLElement | null = null;
    if (item.enableCloseButton) {
      closeButton = document.createElement("span");
      closeButton.className = "dt-close";
      closeButton.textContent = "×";
      toastElement.appendChild(closeButton);
    }

    if (item.enableProgress) {
      const progress = document.createElement("div");
      progress.className = "dt-progress-bar";
      progress.style.animationDuration = `${duration}s`;
      toastElement.appendChild(progress);
    }

    if (this.options.position?.vertical === "top") {
      this.toastWrapperElement.insertAdjacentElement("afterbegin", toastElement);
    } else {
      this.toastWrapperElement.appendChild(toastElement);
    }

    toastElement.timer = window.setTimeout(() => this.hide(toastElement), duration * 1000);

    // 직접 만든 닫기 버튼에만 동작을 붙인다. (text 안의 .dt-close 로 가로챌 수 없다)
    if (closeButton) {
      closeButton.addEventListener("click", () => {
        this.hide(toastElement, true);
      });
    }
  }

  /* ------------------------------ */

  show = (viewItems: ToastOptions["items"]) => {
    if (!viewItems || !this.toastWrapperElement) return this;

    let items: Array<string | ToastItem> = [];

    if (typeof viewItems === "string") items = [viewItems];
    else if (isArray(viewItems)) items = viewItems;
    else items = [viewItems];

    items.forEach((item) => {
      let viewItem: ToastItem = typeof item === "string" ? { text: item } : item;
      if (!viewItem) return;

      viewItem = Object.assign(
        {},
        defaultToastItem,
        {
          enableCloseButton: viewItem.enableCloseButton ?? this.options.enableCloseButton,
          enableProgress: viewItem.enableProgress ?? this.options.enableProgress,
          duration: viewItem.duration ?? this.options.duration,
          textColor: viewItem.textColor ?? this.options.textColor,
        },
        viewItem,
      );

      this.addItem(viewItem);
    });

    return this;
  };

  /* ------------------------------ */

  hide(toastElement: HTMLElement, forceClose = false) {
    const element = toastElement as ToastElement;
    // 이미 닫는 중이거나 이 toast 의 항목이 아니면 무시한다. (두 번 닫아 개수가 어긋나지 않게 한다)
    if (!element || !this.toastWrapperElement || element.classList.contains("hide") || element.parentNode !== this.toastWrapperElement) return;

    if (!forceClose && this.options.hideCallback) {
      if (this.options.hideCallback.call(this, element) === false) return;
    }

    this.viewItemCount--;
    element.classList.add("hide");

    if (element.timer) clearTimeout(element.timer);
    element.timer = undefined;

    setTimeout(() => {
      if (element.parentNode) element.parentNode.removeChild(element);
    }, REMOVE_DELAY);

    if (!this.options.keepInstance && this.viewItemCount < 1) {
      this.destroy();
    }
  }

  /* ------------------------------ */

  /** toast 제거. 남은 항목의 타이머를 정리한다. 여러 번 호출해도 된다. */
  destroy = () => {
    const wrapper = this.toastWrapperElement;
    if (!wrapper) return;

    Array.prototype.forEach.call(wrapper.children, (element: ToastElement) => {
      if (element.timer) clearTimeout(element.timer);
      element.timer = undefined;
    });

    if (wrapper.parentNode) wrapper.parentNode.removeChild(wrapper);
  };
}
