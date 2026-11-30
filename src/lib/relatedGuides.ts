import type { Guide } from "@/data/guides";
import { DIGITAL_CATEGORIES, getTool, isHiddenTool, type Category } from "@/data/tools";

// 가이드 아래 "함께 읽으면 좋은 글"에 넣을 글을 고릅니다.
// 같은 계산기 글 → 같은 분류 글 → 같은 묶음(돈·생활 / PDF·이미지 같은 디지털 도구) 글 순서로 채웁니다.
// 같은 조건 안에서는 이 글 바로 다음(더 예전) 글부터 차례로 골라, 링크가 최신 글 몇 편에 몰리지 않고 모든 글로 고르게 이어지게 합니다.
export const RELATED_LIMIT = 4;

const categoryOf = (g: Guide): Category | undefined => {
  if (!g.tool || g.tool === "moim") return "생활"; // 계산기 없는 글·모임 정산 글
  return getTool(g.tool)?.category;
};

const isDigital = (c: Category | undefined) => !!c && DIGITAL_CATEGORIES.includes(c);

/** list는 공개된 가이드 목록(최신순)입니다. */
export function relatedGuides(guide: Guide, list: Guide[], limit = RELATED_LIMIT): Guide[] {
  const idx = list.findIndex((g) => g.slug === guide.slug);
  const ordered = idx < 0 ? list : [...list.slice(idx + 1), ...list.slice(0, idx)];
  const pool = ordered.filter((g) => g.slug !== guide.slug && !(g.tool && isHiddenTool(g.tool)));
  const cat = categoryOf(guide);
  // 마지막 단계(같은 묶음)에서는 글이 적은 분류의 글을 먼저 넣어, 한두 편뿐인 분류의 글도 다른 글에서 링크되게 합니다.
  const catSize = new Map<Category | undefined, number>();
  for (const g of list) catSize.set(categoryOf(g), (catSize.get(categoryOf(g)) ?? 0) + 1);
  const bySmallCategory = [...pool].sort((a, b) => (catSize.get(categoryOf(a)) ?? 0) - (catSize.get(categoryOf(b)) ?? 0));
  // 같은 분류 안에서는 제목에 같은 낱말(두 글자 이상)이 많은 글을 먼저 넣습니다. 같으면 위의 차례(이 글 다음 글부터)대로.
  const words = (t: string) => new Set(t.replace(/[^가-힣A-Za-z0-9]+/g, " ").split(" ").filter((w) => w.length >= 2));
  const mine = words(guide.title);
  const overlap = (g: Guide) => [...words(g.title)].filter((w) => mine.has(w)).length;
  const byTitle = [...pool].sort((a, b) => overlap(b) - overlap(a));
  const sameTool = (g: Guide) => !!guide.tool && g.tool === guide.tool;
  const sameCategory = (g: Guide) => !!cat && categoryOf(g) === cat;
  const sameGroup = (g: Guide) => isDigital(categoryOf(g)) === isDigital(cat);

  const picked: Guide[] = [];
  const fill = (upTo: number, tiers: [(g: Guide) => boolean, Guide[]][]) => {
    for (const [inTier, candidates] of tiers) {
      for (const g of candidates) {
        if (picked.length >= upTo) return;
        if (inTier(g) && !picked.includes(g)) picked.push(g);
      }
    }
  };
  // 앞 칸은 가까운 글(같은 계산기 → 같은 분류에서 제목이 비슷한 글),
  // 마지막 한 칸은 같은 분류의 "다음 글"로 채워 어느 글이든 다른 글에서 한 번은 링크되게 합니다.
  fill(limit - 1, [[sameTool, pool], [sameCategory, byTitle]]);
  fill(limit, [[sameCategory, pool], [sameGroup, bySmallCategory]]);
  return picked;
}
