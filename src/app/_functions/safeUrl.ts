// NOTE: CMS入稿値など外部由来のURLを href / src に渡す前に通す。
// javascript: / data: などのスキームを弾き、http(s) と同一オリジン相対パスのみ許可する。
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

export function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const url = value.trim();
  if (url === "") return undefined;

  // 同一オリジン相対パス（"//" 始まりのプロトコル相対URLは除外）とページ内アンカー
  if ((url.startsWith("/") && !url.startsWith("//")) || url.startsWith("#")) {
    return url;
  }

  try {
    return ALLOWED_PROTOCOLS.has(new URL(url).protocol) ? url : undefined;
  } catch {
    return undefined;
  }
}
