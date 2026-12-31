// NOTE: microCMS の記事HTMLを許可リスト方式でサニタイズしながら React 要素に変換する。
// CMSアカウントの乗っ取りやAPI経由の改ざんがあっても、スクリプト実行や
// 外部フォームへの誘導が起きないようにする（XSS対策）。
import parse, {
  domToReact,
  Element,
  type DOMNode,
  type HTMLReactParserOptions,
} from "html-react-parser";
import { safeUrl } from "./safeUrl";

// タグごとに許可する属性。ここに無いタグは中身だけ残してタグを外す。
const GLOBAL_ATTRS = ["id", "class", "style", "title"];
const ALLOWED_TAGS: Record<string, string[]> = {
  h1: [],
  h2: [],
  h3: [],
  h4: [],
  h5: [],
  h6: [],
  p: [],
  br: [],
  hr: [],
  div: [],
  span: [],
  strong: [],
  b: [],
  em: [],
  i: [],
  u: [],
  s: [],
  small: [],
  sub: [],
  sup: [],
  blockquote: [],
  code: [],
  pre: [],
  ul: [],
  ol: ["start", "type"],
  li: [],
  table: [],
  thead: [],
  tbody: [],
  tr: [],
  th: ["colspan", "rowspan"],
  td: ["colspan", "rowspan"],
  figure: [],
  figcaption: [],
  a: ["href", "target"],
  img: ["src", "alt", "width", "height"],
  iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder"],
};

// 中身ごと捨てるタグ（タグを外して中身を残すと危険、または無意味なもの）
const DROP_TAGS = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "object",
  "embed",
  "applet",
  "base",
  "link",
  "meta",
  "form",
  "input",
  "button",
  "select",
  "textarea",
  "svg",
  "math",
]);

const URL_ATTRS = new Set(["href", "src"]);

// 埋め込みを許可する iframe の配信元
const ALLOWED_IFRAME_HOSTS = new Set([
  "www.youtube.com",
  "www.youtube-nocookie.com",
]);

function isAllowedIframeSrc(src: string): boolean {
  try {
    const url = new URL(src);
    return url.protocol === "https:" && ALLOWED_IFRAME_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

const options: HTMLReactParserOptions = {
  replace(domNode) {
    if (!(domNode instanceof Element)) return;

    const tag = domNode.name.toLowerCase();
    if (DROP_TAGS.has(tag)) return <></>;

    const allowed = ALLOWED_TAGS[tag];
    if (!allowed) {
      return <>{domToReact(domNode.children as DOMNode[], options)}</>;
    }

    const attribs: Record<string, string> = {};
    for (const [rawName, value] of Object.entries(domNode.attribs)) {
      const name = rawName.toLowerCase();
      if (!GLOBAL_ATTRS.includes(name) && !allowed.includes(name)) continue;
      if (URL_ATTRS.has(name)) {
        const url = safeUrl(value);
        if (url === undefined) continue;
        attribs[name] = url;
        continue;
      }
      attribs[name] = value;
    }

    if (tag === "iframe") {
      if (!attribs.src || !isAllowedIframeSrc(attribs.src)) return <></>;
      attribs.referrerpolicy = "strict-origin-when-cross-origin";
      attribs.loading = "lazy";
    }

    if (tag === "a" && attribs.target) {
      if (attribs.target === "_blank") {
        attribs.rel = "noopener noreferrer";
      } else {
        delete attribs.target;
      }
    }

    // 属性を差し替えた要素を、子要素も同じルールで処理しながら既定の変換に任せる
    domNode.attribs = attribs;
  },
};

export function parseArticle(html: string) {
  return parse(html, options);
}
