import { describe, expect, it } from "vitest";
import { scheduledGuides, guides } from "@/data/guides";
import { guideExtras } from "@/data/extras";

// 돈 가이드의 도입부(검색 설명과 글 첫 문단)는 답과 숫자부터 씁니다(2026-11-30).
// 도입부에 적은 금액·비율이 본문(또는 제목)에 그대로 있는지 확인해, 요율이 바뀌어 본문만 달라지는 일을 막습니다.
const ANSWER_FIRST = [
  "2026-social-insurance-rates", "salary-vs-take-home", "severance-pay-guide", "weekly-holiday-pay-guide", "2026-minimum-wage",
  "annual-leave-guide", "unemployment-benefit-basics", "interest-income-tax", "brokerage-fee-guide", "employer-social-insurance-cost",
  "installment-savings-interest", "loan-repayment-methods", "year-end-tax-settlement-basics", "freelancer-3-3-tax", "fixed-vs-variable-rate",
  "deposit-protection-limit", "jeonse-monthly-rent-conversion", "rental-contract-checklist", "overtime-night-holiday-pay",
  "ordinary-vs-average-wage", "monthly-rent-tax-credit", "simple-vs-compound-interest", "loan-prepayment-and-refinance",
  "hourly-monthly-annual-wage", "monthly-savings-plan", "apartment-area-pyeong", "year-end-tax-preview-card-deduction",
  "pension-savings-irp-tax-credit", "health-insurance-after-resignation", "retirement-pension-db-vs-dc", "credit-score-and-loan-rate",
  "job-change-year-end-tax", "part-time-first-paycheck", "car-installment-lease-rent", "emergency-fund-parking-account",
  "moving-costs-checklist", "employment-contract-checklist", "dismissal-vs-recommended-resignation", "overdraft-vs-credit-loan",
  "lease-registration-order", "medical-expense-tax-credit", "annual-leave-promotion", "price-per-pyeong", "split-bank-accounts",
];
// 도입부에서 새로 계산해 본문에는 없는 값(연봉 4,000만 원 ÷ 12)
const DERIVED: Record<string, string[]> = { "salary-vs-take-home": ["333"] };

// 보강 글(extras)을 적용한 최종 글. 예약 글도 확인하려고 공개 여부와 상관없이 만듭니다.
const finalGuide = (slug: string) => {
  const g = scheduledGuides.find((x) => x.slug === slug)!;
  const x = guideExtras[slug];
  return {
    ...g,
    description: x?.description ?? g.description,
    sections: x ? (x.mode === "replace" ? x.sections : [...g.sections, ...x.sections]) : g.sections,
  };
};

describe("돈 가이드 도입부", () => {
  it("목록의 글이 모두 있다", () => {
    for (const slug of ANSWER_FIRST) expect(scheduledGuides.some((g) => g.slug === slug), slug).toBe(true);
    expect(guides.length).toBeGreaterThan(0);
  });

  it.each(ANSWER_FIRST)("%s: 도입부의 금액·비율이 본문에 있다", (slug) => {
    const g = finalGuide(slug);
    const body = [g.title, ...g.sections.flatMap((s) => [s.heading, ...(s.body ?? []), JSON.stringify(s.table ?? "")])].join(" ");
    const nums = g.description.match(/\d[\d,.]*(?=\s?(?:원|만 원|%))/g) ?? [];
    const missing = nums.filter((v) => !body.includes(v) && !(DERIVED[slug] ?? []).includes(v));
    expect(missing, g.description).toEqual([]);
  });

  it.each(ANSWER_FIRST)("%s: 도입부는 160자 안이다", (slug) => {
    expect(finalGuide(slug).description.length).toBeLessThanOrEqual(160);
  });
});
