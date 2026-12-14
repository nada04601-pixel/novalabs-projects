// 사이트맵 <lastmod>에 넣을 "실제로 고친 날"을 git 기록에서 찾아 src/data/pageDates.generated.ts에 적습니다.
// - 도구: 도구 화면 컴포넌트와 그 컴포넌트가 쓰는 src/lib·src/data 파일(2단계까지) 중 가장 최근에 고친 날
// - 소개·문의·약관·개인정보·모임 정산: 그 페이지 폴더의 파일 중 가장 최근에 고친 날
// - 아직 커밋하지 않고 고친 파일은 오늘 날짜로 봅니다.
// git이 없거나 기록이 얕게(shallow) 받아진 빌드 환경에서는 날짜가 틀어지므로 저장소에 있는 파일을 그대로 씁니다.
// 첫 화면·도구함·가이드 목록 날짜는 이 파일이 아니라 src/app/sitemap.ts가 도구·가이드 날짜로 계산합니다.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const outFile = path.join(root, "src/data/pageDates.generated.ts");

const git = (args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

function gitUsable() {
  try {
    return git(["rev-parse", "--is-shallow-repository"]) === "false";
  } catch {
    return false;
  }
}

if (!gitUsable()) {
  console.log("[page-dates] git 기록이 없거나 얕아서 저장소의 pageDates.generated.ts를 그대로 씁니다.");
  process.exit(0);
}

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
const dirty = new Set(
  git(["status", "--porcelain", "--untracked-files=all"])
    .split("\n")
    .filter(Boolean)
    .map((l) => l.slice(3).split(" -> ").pop().replace(/^"|"$/g, "")),
);

const dateCache = new Map();
function fileDate(rel) {
  const key = rel.replace(/\\/g, "/");
  if (dateCache.has(key)) return dateCache.get(key);
  let d = "";
  if (dirty.has(key)) d = today;
  else {
    try {
      // 한국 시간 기준 커밋 날짜
      const iso = git(["log", "-1", "--format=%cI", "--", key]);
      if (iso) d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(iso));
    } catch {
      d = "";
    }
  }
  dateCache.set(key, d);
  return d;
}

const maxDate = (dates) => dates.filter(Boolean).sort().pop() ?? "";

// 여러 페이지가 같이 쓰는 큰 파일은 한 도구를 고친 날로 치지 않습니다.
const SHARED = new Set(["src/data/tools.ts", "src/data/guides.ts", "src/data/site.ts", "src/data/nav.ts", "src/lib/format.ts"]);

function resolveImport(spec, fromRel) {
  let base;
  if (spec.startsWith("@/")) base = path.join("src", spec.slice(2));
  else if (spec.startsWith(".")) base = path.join(path.dirname(fromRel), spec);
  else return null;
  for (const cand of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts"), path.join(base, "index.tsx")]) {
    const abs = path.join(root, cand);
    if (existsSync(abs) && statSync(abs).isFile()) return cand.replace(/\\/g, "/");
  }
  return null;
}

function deps(rel, depth) {
  const files = new Set([rel]);
  if (depth === 0) return files;
  const src = readFileSync(path.join(root, rel), "utf8");
  for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
    const dep = resolveImport(m[1], rel);
    if (!dep || SHARED.has(dep)) continue;
    if (!["src/components/", "src/lib/", "src/data/"].some((p) => dep.startsWith(p))) continue;
    for (const f of deps(dep, depth - 1)) files.add(f);
  }
  return files;
}

// 도구 slug → 화면 컴포넌트 (src/app/tools/[slug]/page.tsx의 calculators 표)
const toolPage = "src/app/tools/[slug]/page.tsx";
const pageSrc = readFileSync(path.join(root, toolPage), "utf8");
const componentFile = {};
for (const m of pageSrc.matchAll(/import\s+(\w+)\s+from\s+["'](@\/components\/[^"']+)["']/g)) {
  const file = resolveImport(m[2], toolPage);
  if (file) componentFile[m[1]] = file;
}
// 도구 설명 글(src/data/tools.ts)은 여러 도구가 한 파일에 있어서, 그 도구의 줄만 줄별 기록(git blame)으로 봅니다.
function blameDates(rel) {
  const toKst = (sec) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(sec * 1000));
  const out = git(["blame", "--line-porcelain", "--", rel]);
  const dates = [];
  let cur = "";
  for (const line of out.split("\n")) {
    if (line.startsWith("committer-time ")) cur = toKst(Number(line.slice(15)));
    else if (line.startsWith("\t")) dates.push(cur);
  }
  return dates; // 줄 번호 - 1 → 날짜. 커밋 안 한 줄은 지금 시각이라 오늘이 됩니다.
}
const toolsRel = "src/data/tools.ts";
const toolsLines = readFileSync(path.join(root, toolsRel), "utf8").split("\n");
const toolsBlame = blameDates(toolsRel);
const slugLines = toolsLines.flatMap((l, i) => {
  const m = l.match(/^\s+slug: "([a-z0-9-]+)"/);
  return m ? [{ slug: m[1], line: i }] : [];
});
const textDate = {};
slugLines.forEach(({ slug, line }, k) => {
  const end = k + 1 < slugLines.length ? slugLines[k + 1].line - 1 : toolsLines.length;
  textDate[slug] = maxDate(toolsBlame.slice(line, end));
});

// 도구 보강 내용(src/data/extras/*/toolPages.ts)은 파일마다 도구 몇 개씩이라 그 파일을 고친 날을 씁니다.
const extrasFiles = {};
for (const dir of readdirSync(path.join(root, "src/data/extras"))) {
  const rel = `src/data/extras/${dir}/toolPages.ts`;
  if (!existsSync(path.join(root, rel))) continue;
  const src = readFileSync(path.join(root, rel), "utf8");
  for (const m of src.matchAll(/^ {2}"?([a-z0-9-]+)"?: \{/gm)) (extrasFiles[m[1]] ??= []).push(rel);
}

const table = pageSrc.slice(pageSrc.indexOf("const calculators"));
const toolDates = {};
for (const m of table.matchAll(/^\s*"?([a-z0-9-]+)"?\s*:\s*<(\w+)/gm)) {
  const slug = m[1];
  const file = componentFile[m[2]];
  if (!file) continue;
  const files = [...deps(file, 2)];
  for (const ex of extrasFiles[slug] ?? []) for (const f of deps(ex, 1)) files.push(f);
  toolDates[slug] = maxDate([...files.map(fileDate), textDate[slug] ?? ""]);
}

function dirDate(relDir) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(path.join(root, d))) {
      const rel = `${d}/${name}`;
      if (statSync(path.join(root, rel)).isDirectory()) walk(rel);
      else out.push(fileDate(rel));
    }
  };
  walk(relDir);
  return maxDate(out);
}

const pageDates = {};
for (const p of ["about", "contact", "terms", "privacy", "moim"]) pageDates[`/${p}`] = dirDate(`src/app/${p}`);
pageDates["/"] = fileDate("src/app/page.tsx");
pageDates["/tools"] = fileDate("src/app/tools/page.tsx");
pageDates["/guides"] = fileDate("src/app/guides/page.tsx");

const sortObj = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const body = `// scripts/page-dates.mjs가 npm run build 전에 git 기록으로 만듭니다. 손으로 고치지 마세요.
// 사이트맵 <lastmod>에 넣는 "그 페이지를 실제로 고친 날"(한국 시간, YYYY-MM-DD)입니다.
export const toolDates: Record<string, string> = ${JSON.stringify(sortObj(toolDates), null, 2)};

export const pageDates: Record<string, string> = ${JSON.stringify(sortObj(pageDates), null, 2)};
`;
const prev = existsSync(outFile) ? readFileSync(outFile, "utf8") : "";
if (prev !== body) writeFileSync(outFile, body);
console.log(`[page-dates] 도구 ${Object.keys(toolDates).length}개, 페이지 ${Object.keys(pageDates).length}개 날짜를 적었습니다.`);
