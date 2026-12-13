import { RATES as RATES_2026 } from "./2026";
import { RATES_2027 } from "./2027";

export type Rates = typeof RATES_2026;
export type RateYear = 2026 | 2027;

export const RATES_BY_YEAR: Record<RateYear, Rates> = { 2026: RATES_2026, 2027: RATES_2027 };
export const RATE_YEARS: RateYear[] = [2027, 2026];
// 계산기에서 처음 고른 연도. 연초 급여를 미리 계산하는 사람이 많아 2027년을 기본으로 둡니다.
export const DEFAULT_RATE_YEAR: RateYear = 2027;
// 연도를 고를 수 있는 계산기(도구 주소)
export const YEAR_SELECT_TOOLS = ["net-salary", "social-insurance", "weekly-holiday-pay", "wage-converter"];

export const rateYearLabel = (y: RateYear) =>
  y === 2027 ? "2027년 (2027년 1월부터)" : "2026년";
