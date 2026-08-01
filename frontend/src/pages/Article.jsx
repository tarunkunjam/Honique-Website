import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function Article() {
    const { slug } = useParams();
    const [a, setA] = useState(null);

    useEffect(() => {
        setA(null);
        api.get(`/learn/articles/${slug}`).then(({ data }) => setA(data)).catch(() => setA(false));
    }, [slug]);

    const jsonLd = a ? {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: a.title,
        description: a.excerpt || a.summary || undefined,
        image: a.cover_image || undefined,
        author: { "@type": "Organization", name: a.author || "Honique Farms" },
        publisher: { "@type": "Organization", name: "Honique Farms" },
        datePublished: a.published_at || a.created_at,
        dateModified: a.updated_at,
    } : null;

    usePageMeta({
        title: a?.title,
        description: a?.excerpt || a?.summary,
        ogImage: a?.cover_image,
        ogType: "article",
        jsonLd,
    });

    if (a === false) return (
        <div className="container-hf py-24 text-center">
            <div className="font-display text-3xl text-brand-bark">Article not found</div>
            <Link to="/learn" className="btn-outline mt-6 inline-flex">Back to Learn</Link>
        </div>
    );
    if (!a) return <div className="container-hf py-24 text-brand-bark-2">Loading…</div>;

    const refs = a.references;
    const refsArr = Array.isArray(refs) ? refs : null;

    return (
        <article className="container-hf py-12 max-w-3xl">
            <nav className="text-xs text-brand-bark-2 mb-6" aria-label="Breadcrumb">
                <Link to="/learn" className="hover:text-brand-moss">Learn</Link>
                <span className="mx-2">/</span>
                <Link to={`/learn/${a.category_slug}`} className="hover:text-brand-moss">{a.category_slug}</Link>
                <span className="mx-2">/</span>
                <span className="text-brand-bark">{a.title}</span>
            </nav>
            <div className="eyebrow">{a.category_slug}</div>
            <h1 className="mt-3 font-display text-4xl md:text-5xl text-brand-bark leading-tight">{a.title}</h1>
            {(a.summary || a.excerpt) && <p className="mt-4 text-brand-bark-2 text-lg leading-relaxed">{a.summary || a.excerpt}</p>}
            {a.cover_image && (
                <div className="mt-8 aspect-[16/9] overflow-hidden rounded-md">
                    <img src={a.cover_image} alt={a.title} className="h-full w-full object-cover" />
                </div>
            )}
            <div className="mt-10 prose-hf whitespace-pre-wrap">{a.body}</div>
            {refsArr && refsArr.length > 0 && (
                <div className="mt-10 hairline pt-6">
                    <div className="eyebrow">References</div>
                    <ol className="mt-3 list-decimal pl-5 space-y-2 text-sm text-brand-bark-2">
                        {refsArr.map((r, i) => (
                            <li key={i}>
                                <span className="text-brand-bark">{r.title}</span>
                                {r.author ? ` — ${r.author}` : ""}
                                {r.organization ? `, ${r.organization}` : ""}
                                {r.publication ? `, ${r.publication}` : ""}
                                {r.year ? ` (${r.year})` : ""}
                                {r.url && <> · <a href={r.url} target="_blank" rel="noreferrer" className="text-brand-moss underline">source</a></>}
                            </li>
                        ))}
                    </ol>
                </div>
            )}
            {typeof refs === "string" && refs && (
                <div className="mt-10 hairline pt-6">
                    <div className="eyebrow">References</div>
                    <div className="mt-2 text-sm text-brand-bark-2 whitespace-pre-wrap">{refs}</div>
                </div>
            )}
            <div className="mt-12 flex flex-wrap gap-3">
                <Link to={`/learn/${a.category_slug}`} className="btn-outline">More in {a.category_slug}</Link>
                <Link to="/shop" className="btn-primary">Explore Honey</Link>
            </div>
        </article>
    );
}
