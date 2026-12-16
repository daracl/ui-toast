export type ToastStyle = "primary" | "secondary" | "info" | "success" | "warning" | "danger" | "";

/**
 * HTML 정리 방식 (title · text)
 * - 지정 안 함 / true : @daracl/core 의 sanitizeHtml 로 정리
 * - false : 그대로 표시 (신뢰된 값에만 사용)
 * - function : 앱이 지정한 sanitizer (Node 를 반환하면 그대로 추가)
 */
export type ToastSanitize = boolean | ((html: string) => string | Node);

export interface ToastItem {
  /** 제목. 문자열은 sanitize 를 거쳐 표시한다 */
  title?: string | Node;
  /** 내용. 문자열은 sanitize 를 거쳐 표시한다 */
  text?: string | Node;
  enableCloseButton?: boolean;
  textColor?: string;
  enableProgress?: boolean;
  duration?: number;
  style?: ToastStyle;
}

export interface ToastOptions {
  duration?: number;
  width?: string;
  position?: {
    vertical: "top" | "middle" | "bottom";
    horizontal: "left" | "center" | "right";
  };
  enableCloseButton?: boolean;
  zIndex?: number;
  style?: ToastStyle;
  textColor?: string;
  enableProgress?: boolean;
  items?: string | ToastItem | Array<string | ToastItem>;
  keepInstance?: boolean;
  hideCallback?: ((el: HTMLElement) => boolean | void) | false;
  /** title · text 의 HTML 정리 방식 */
  sanitize?: ToastSanitize;
}
