# Toast

Simple toast message

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/darainfo/@daracl%2Ftoast/blob/main/LICENSE)
[![npm version](https://badge.fury.io/js/@daracl%2Ftoast.svg)](https://img.shields.io/npm/v/@daracl%2Ftoast)
[![npm](https://img.shields.io/npm/dt/@daracl%2Ftoast)](https://github.com/darainfo/daracl.toast/releases)
[![minzipped size](https://img.shields.io/bundlephobia/minzip/@daracl%2Ftoast)](https://bundlephobia.com/package/@daracl%2Ftoast)


## Browser Support

![Chrome](https://raw.github.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png) | ![Firefox](https://raw.github.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png) | ![Safari](https://raw.github.com/alrra/browser-logos/master/src/safari/safari_48x48.png) | ![Opera](https://raw.github.com/alrra/browser-logos/master/src/opera/opera_48x48.png) | ![Edge](https://raw.github.com/alrra/browser-logos/master/src/edge/edge_48x48.png) | ![Internet Explorer](https://raw.githubusercontent.com/alrra/browser-logos/main/src/archive/internet-explorer_9-11/internet-explorer_9-11_48x48.png)  
--- | --- | --- | --- | --- |  --- | 
Latest ✔ | Latest ✔ | Latest ✔ | Latest ✔ | Latest ✔ |   ie 11 > |


<p>
<img src="https://github.com/darainfo/daracl.toast/blob/main/demo.gif?raw=true"/>
</p>



# build
```
pnpm install
pnpm run build
pnpm lint        # ESLint + Stylelint (@daracl/lint-config). 자동 수정은 pnpm lint:fix
pnpm test        # jest + jsdom (test/)

```

# 사용방법
```
Daracl.toast.create({ items: [{ text: '한글임 <br/>asdfwef' }],  style: 'success', duration: 3, position: { vertical: 'top', horizontal: 'left' } })
Daracl.toast.create({ items: ['awseawefawefawefaweff <br/>asdfwef', '한글임한글임한글임ㄴㄴㄴㄴ'], style: 'primary', duration: 10, position: { vertical: 'top', horizontal: 'center' } })
var toastObj = Daracl.toast.create({ items: ['awseawefawefawefaweff <br/>asdfwef', 'test'], keepInstance: true, style: 'secondary', duration: 3, position: { vertical: 'top', horizontal: 'right' } })

Daracl.toast.create({ items: ['awseawefawefawefaweff <br/>asdfwef', 'test'], style: 'warning', duration: 10, position: { vertical: 'middle', horizontal: 'left' } })
Daracl.toast.create({ items: [{ text: 'awseawefawefawefaweff <br/>asdfwef'}, 'test'], style: 'success', duration: 5, position: { vertical: 'middle', horizontal: 'center' } })
Daracl.toast.create({ items: ['awseawefawefawefaweff <br/>asdfwef', 'test'], style: 'info', duration: 10, position: { vertical: 'middle', horizontal: 'right' } })

Daracl.toast.create({ items: ['awseawefawefawefaweff <br/>asdfwef', 'test'], style: 'danger', duration: 10, position: { vertical: 'bottom', horizontal: 'left' } })
Daracl.toast.create({ items: ['awseawefawefawefaweff <br/>asdfwef', 'test'], style: 'success', duration: 10, position: { vertical: 'bottom', horizontal: 'center' } })
Daracl.toast.create({ items: [{ text: 'awseawefawefawefaweff <br/>asdfwef', title: 'title', duration:3 }, '한글임한글임한글'], style: 'success', duration: 5000, position: { vertical: 'bottom', horizontal: 'right' } })

```
  

# toast 옵션
| key | 설명 | 기본값 | 옵션값 |
|-----|------|-----|-----|
| duration |  유지 시간(단위 초) |  3 |  |
| width |  넓이 |  '' |  |
| position |   위치 |   vertical: 'top' <br> horizontal: 'right'   |  top, middle, bottom <br>  left, center, right
| enableCloseButton |  닫기 버튼 활성화여부 |  true |  |
| style |  백그라운드 스타일 |  'success' | 'primary', 'secondary' , 'info' , 'success' , 'warning' , 'danger' |
| textColor |  글자 색 |  '#000000' | |
| enableProgress |  프로그래스 바 사용여부 |  true |  |
| keepInstance |  show 가 끝나도 toast 객체를 유지 <br> toast 객체 하나 생성해서 계속 사용할 경우 사용 |  false | 
| hideCallback |  hide after callback 함수 |  false |  retrun 값이 false 일경우 toast가 안닫힘
| sanitize |  title · text 의 HTML 정리 방식 (아래 HTML 보안) |  지정 안 함 | true, false, function |
  
  


# toast item 옵션
| key | 설명 | 기본값 | 옵션값 |
|-----|------|-----|-----|
| title |  제목. 문자열은 sanitize 된다 |  '' | string, Node |
| text |  내용. 문자열은 sanitize 된다 |  '' | string, Node |
| enableCloseButton |  닫기 버튼 활성화여부 |  true |  |
| style |  백그라운드 스타일 |  'success' | 'primary', 'secondary' , 'info' , 'success' , 'warning' , 'danger' |
| textColor |  글자 색 |  '#000000' | |
| enableProgress |  프로그래스 바 사용여부 |  true | |

```

# HTML 보안

toast 의 `title` · `text` 는 오류 메시지나 서버 응답처럼 외부 값이 들어가기 쉬워, 문자열 HTML 을 `@daracl/core` 의 `sanitizeHtml` 로 정리해서 표시한다. 서식 태그(`b`, `br`, `a`, `span` …)는 유지하고 `script` · `iframe` · `form` · `input` · `svg` 등과 `on*` 속성 · `javascript:` URL · `url()` style 은 제거한다.

| sanitize | title · text |
|-----|-----|
| 지정 안 함 (기본), `true` | sanitize |
| `false` | 그대로 (0.0.11 까지의 동작. 신뢰된 값에만 사용) |
| `(html) => string \| Node` | 지정한 함수 (DOMPurify 등) |

- `textColor` 는 `style.color` 로, `duration` 은 숫자로만 쓴다. HTML 이나 다른 CSS 선언을 넣을 수 없다.
- `style` · `position` 은 정해진 값만 class 로 쓴다.
- 글자 그대로 표시하려면 DOM `Node` 를 넘긴다 : `{ text: document.createTextNode(message) }`
- `@daracl/core` 는 `>=0.0.16` 이 필요하다 (peerDependency).

```js
Daracl.toast.create({ items: [{ title: userName, text: serverMessage }] });
```

# 스타일

`style/daracl.toast.scss` 는 z-index 와 keyframes 에 [`@daracl/ui-style`](https://www.npmjs.com/package/@daracl/ui-style) 의 토큰을 사용합니다.
알림 색은 `style` 옵션(success, danger ...)별 고정 색이라 테마(light / dark)와 무관합니다.

> SCSS 원본을 직접 컴파일하는 경우 `@daracl/ui-style` 을 찾을 수 있어야 합니다. (sass CLI : `--load-path=node_modules`)
> 전역 `fadeIn` / `fadeOut` keyframes 는 `dtst-fade-in` / `dtst-fade-out` 으로 이름이 바뀌었습니다.
