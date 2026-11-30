import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getGuide, guides } from "@/data/guides";
import { getTool } from "@/data/tools";
import { site } from "@/data/site";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShareButtons from "@/components/ShareButtons";
import AuthorBox from "@/components/AuthorBox";
import { ContentSections, SourceList } from "@/components/ContentSections";
import { relatedGuides } from "@/lib/relatedGuides";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: `/guides/${guide.slug}` },
    openGraph: { type: "article", title: guide.title, description: guide.description },
  };
}

export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const tool = guide.tool ? getTool(guide.tool) : undefined;
  // 모임 정산은 /tools 아래가 아닌 /moim에 있습니다.
  const toolLink = guide.tool === "moim" ? { href: "/moim", title: "모임 정산 계산기" } : tool && { href: `/tools/${tool.slug}`, title: tool.title };
  const others = relatedGuides(guide, guides);

  return (
    <article className="w page">
      <Breadcrumbs items={[{ label: "가이드", href: "/guides" }, { label: guide.title }]} />
      <h1>{guide.title}</h1>
      <p className="meta">
        <time dateTime={guide.date}>{guide.date.replaceAll("-", ".")}</time>
        {guide.updated && guide.updated !== guide.date && (
          <> · 고침 <time dateTime={guide.updated}>{guide.updated.replaceAll("-", ".")}</time></>
        )}{" "}
        · {site.operator.name}
      </p>
      <p className="lead">{guide.description}</p>

      <ContentSections sections={guide.sections} />

      {toolLink && (
        <p>
          <Link className="btn" href={toolLink.href}>{toolLink.title} 바로가기</Link>
        </p>
      )}

      {guide.sources && <SourceList sources={guide.sources} checked={guide.updated} />}

      <AuthorBox updated={guide.updated} />

      <ShareButtons title={guide.title} path={`/guides/${guide.slug}`} />

      {others.length > 0 && (
        <aside className="related">
          <h2>함께 읽으면 좋은 글</h2>
          <ul>
            {others.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`}>{g.title}</Link></li>)}
          </ul>
        </aside>
      )}

      <p className="note">
        이 글은 작성일 기준의 일반적인 정보이며 법령이나 제도가 바뀌면 달라질 수 있습니다. 개별 상황에 대한 판단은 관계 기관이나 전문가에게 확인하세요.
      </p>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: guide.title,
            description: guide.description,
            datePublished: guide.date,
            dateModified: guide.updated ?? guide.date,
            author: { "@type": "Organization", name: site.operator.name, url: `${site.url}/about` },
            publisher: { "@type": "Organization", name: site.name, url: site.url },
            mainEntityOfPage: `${site.url}/guides/${guide.slug}`,
          }),
        }}
      />
    </article>
  );
}
