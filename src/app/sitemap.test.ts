import { describe, expect, it } from "vitest";
import sitemap from "./sitemap";
import { listedTools } from "@/data/tools";
import { toolDates } from "@/data/pageDates.generated";

// <lastmod>가 빌드 시각 하나로 모두 같으면 구글이 무시합니다(2026-12-14). 페이지마다 실제로 고친 날이 들어가는지 봅니다.
describe("sitemap lastmod", () => {
  const entries = sitemap();

  it("모든 주소에 날짜가 있고 미래가 아니다", () => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
    for (const e of entries) {
      expect(e.lastModified, e.url).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect((e.lastModified as string) <= today, e.url).toBe(true);
    }
  });

  it("날짜가 하나로 같지 않다", () => {
    const days = new Set(entries.map((e) => e.lastModified));
    expect(days.size).toBeGreaterThan(5);
  });

  it("공개 도구는 모두 고친 날 기록이 있다", () => {
    const missing = listedTools.filter((t) => !toolDates[t.slug]).map((t) => t.slug);
    expect(missing).toEqual([]);
  });
});
