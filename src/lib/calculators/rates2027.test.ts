import { describe, expect, it } from "vitest";
import { calcSocialInsurance } from "./socialInsurance";
import { calcNetSalary } from "./netSalary";
import { RATES_BY_YEAR } from "@/data/rates/byYear";

const R27 = RATES_BY_YEAR[2027];
const base = { monthlyPay: 3_200_000, monthlyNonTaxable: 200_000, stability: "under150" as const, industrialPermille: 6.6 };
const row = (r: ReturnType<typeof calcSocialInsurance>, key: string) => r.rows.find((x) => x.key === key)!;

describe("2027년 요율", () => {
  it("확정된 값만 바뀐다", () => {
    expect(R27.minimumWage).toBe(10_700);
    expect(R27.pension.rate).toBe(0.05);
    expect(R27.health.rate).toBe(0.03595);
    expect(R27.longTermCare.rateOfHealth).toBe(0.139);
    expect(R27.employment.rate).toBe(0.009);
  });

  it("월 보수 300만 원: 국민연금 15만 원, 장기요양 14,990원", () => {
    const r = calcSocialInsurance(base, R27);
    expect(row(r, "pension").employee).toBe(150_000);
    expect(row(r, "health").employee).toBe(107_850);
    expect(row(r, "longTermCare").employee).toBe(14_990);
    expect(row(r, "unemployment").employee).toBe(27_000);
  });

  it("연봉 실수령액 계산기와 4대보험 계산기의 근로자 부담분이 같다", () => {
    for (const monthly of [2_236_300, 3_000_000, 8_000_000]) {
      const s = calcSocialInsurance({ ...base, monthlyPay: monthly }, R27);
      const n = calcNetSalary({ annualSalary: monthly * 12, monthlyNonTaxable: 200_000, dependents: 1, children: 0 }, R27);
      expect(row(s, "pension").employee).toBe(n.pension);
      expect(row(s, "longTermCare").employee).toBe(n.longTermCare);
    }
  });

  it("연도를 안 주면 2026년 값 그대로(기존 글의 계산 예시가 바뀌지 않음)", () => {
    expect(row(calcSocialInsurance(base), "pension").employee).toBe(142_500);
  });
});
