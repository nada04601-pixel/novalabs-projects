"use client";
import { RATE_YEARS, rateYearLabel, type RateYear } from "@/data/rates/byYear";

export default function RateYearSelect({ value, onChange }: { value: RateYear; onChange: (y: RateYear) => void }) {
  return (
    <label>적용 연도
      <select value={value} onChange={(e) => onChange(Number(e.target.value) as RateYear)}>
        {RATE_YEARS.map((y) => <option key={y} value={y}>{rateYearLabel(y)}</option>)}
      </select>
    </label>
  );
}
