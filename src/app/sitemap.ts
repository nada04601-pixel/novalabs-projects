import type { MetadataRoute } from "next";
import { listedTools } from "@/data/tools";
import { guides } from "@/data/guides";
import { site } from "@/data/site";
import { pageDates, toolDates } from "@/data/pageDates.generated";

export const dynamic = "force-static";

// <lastmod>에는 빌드 시각이 아니라 그 페이지를 실제로 고친 날을 넣습니다.
// 모든 페이지에 같은 빌드 시각을 넣으면 구글이 lastmod를 믿지 않고 무시합니다(2026-12-14).
// 시각 없이 날짜(YYYY-MM-DD, 한국 시간)만 적습니다. Date로 넣으면 세계 표준시로 바뀌어 하루 전 날짜처럼 보입니다.
// 도구·고정 페이지 날짜는 scripts/page-dates.mjs가 git 기록으로 만든 src/data/pageDates.generated.ts에서 옵니다.
const latest = (dates: (string | undefined)[]) => dates.filter((d): d is string => !!d).sort().pop();

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (p: string) => `${site.url}${p}`;
  const guideDate = (g: (typeof guides)[number]) => latest([g.date, g.updated]);

  // 숨긴 도구(HIDDEN_TOOLS)는 noindex라 넣지 않습니다.
  const toolPages = listedTools.map((t) => ({ url: url(`/tools/${t.slug}`), lastModified: toolDates[t.slug] }));
  const guidePages = guides.map((g) => ({ url: url(`/guides/${g.slug}`), lastModified: guideDate(g) }));

  // 목록 페이지는 목록에 든 글·도구가 바뀐 날도 고친 날로 봅니다.
  const lastTool = latest(listedTools.map((t) => toolDates[t.slug]));
  const lastGuide = latest(guides.map(guideDate));
  const listDates: Record<string, string | undefined> = {
    "": latest([pageDates["/"], lastTool, lastGuide]),
    "/tools": latest([pageDates["/tools"], lastTool]),
    "/guides": latest([pageDates["/guides"], lastGuide]),
  };

  // /lotto는 애드센스 심사 동안 noindex라 넣지 않습니다(src/data/nav.ts HIDDEN_PAGES).
  const pages = ["", "/tools", "/moim", "/guides", "/about", "/contact", "/terms", "/privacy"].map((p) => ({
    url: url(p),
    lastModified: p in listDates ? listDates[p] : pageDates[p],
  }));
  // 로또 회차 페이지(/lotto/[회차])는 noindex라 사이트맵에 넣지 않습니다.
  // 영어 페이지(/en)도 애드센스 심사 동안 noindex로 두어 넣지 않습니다(2026-11-23, src/app/en/layout.tsx).
  return [...pages, ...toolPages, ...guidePages];
}
