import { describe, expect, it } from "vitest";
import { guides } from "@/data/guides";
import { getTool } from "@/data/tools";
import { RELATED_LIMIT, relatedGuides } from "./relatedGuides";

describe("relatedGuides", () => {
  it("모든 공개 가이드에 자기 자신을 뺀 서로 다른 글을 4편씩 붙인다", () => {
    for (const g of guides) {
      const r = relatedGuides(g, guides);
      expect(r.length, g.slug).toBe(RELATED_LIMIT);
      expect(r.some((x) => x.slug === g.slug), g.slug).toBe(false);
      expect(new Set(r.map((x) => x.slug)).size, g.slug).toBe(r.length);
    }
  });

  it("같은 계산기 글이 있으면 먼저 넣는다(마지막 한 칸은 같은 분류의 다음 글)", () => {
    for (const g of guides.filter((x) => x.tool)) {
      const same = guides.filter((x) => x.slug !== g.slug && x.tool === g.tool).length;
      const r = relatedGuides(g, guides);
      const head = r.slice(0, Math.min(same, RELATED_LIMIT - 1));
      expect(head.every((x) => x.tool === g.tool), g.slug).toBe(true);
    }
  });

  it("돈 계산 글에는 같은 분류 글을 붙인다", () => {
    const money = guides.filter((x) => x.tool && ["급여·근로", "대출·저축"].includes(getTool(x.tool)?.category ?? ""));
    for (const g of money) {
      const cat = getTool(g.tool!)!.category;
      for (const x of relatedGuides(g, guides)) expect(getTool(x.tool!)?.category, `${g.slug} → ${x.slug}`).toBe(cat);
    }
  });

  it("모든 공개 가이드가 다른 가이드 한 편 이상에서 링크된다", () => {
    const linked = new Set(guides.flatMap((g) => relatedGuides(g, guides).map((x) => x.slug)));
    const orphans = guides.filter((g) => !linked.has(g.slug)).map((g) => g.slug);
    expect(orphans).toEqual([]);
  });
});
