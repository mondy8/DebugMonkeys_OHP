import { client } from "@/libs/client";
import { details } from "@/types/cms-types";

// microCMS のコンテンツIDとして有効な文字のみ許可する。
// SDK は endpoint / contentId をエンコードせず URL に連結するため、
// "?" や "../" を含む値を渡すとクエリ注入や他エンドポイントの参照ができてしまう。
const CONTENT_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export async function getGameData(game: string): Promise<details | null> {
  if (!CONTENT_ID_PATTERN.test(game)) return null;
  try {
    return await client.get({
      endpoint: "details",
      contentId: game,
    });
  } catch (error) {
    console.error(error);
    return null;
  }
}
