import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";

export default function Article() {
    const { category, slug } = useParams();
    const [a, setA] = useState(null);

    useEffect(() => {
        setA(null);
        api.get(`/learn/articles/${slug}`).then(({ data }) => setA(data)).catch(() => setA(false));
    }, [slug]);

    if (a === false) return (
        <div className="container-hf py-24 text-center">
            <div className="font-display text-3xl text-brand-bark">Article not found</div>
            <Link to="/learn" className="btn-outline mt-6 inline-flex">Back to Learn</Link>
        </div>
    );
    if (!a) return <div className="container-hf py-24 text-brand-bark-2">Loading…</div>;

    return (
        <article className="container-hf py-12 max-w-3xl">
            <nav className="text-xs text-brand-bark-2 mb-6">
                <Link to="/learn" className="hover:text-brand-moss">Learn</Link>
                <span className="mx-2">/</span>
                <Link to={`/learn/${a.category_slug}`} className="hover:text-brand-moss">{a.category_slug}</Link>
                <span className="mx-2">/</span>
                <span className="text-brand-bark">{a.title}</span>
            </nav>
            <div className="eyebrow">{a.category_slug}</div>
            <h1 className="mt-3 font-display text-4xl md:text-5xl text-brand-bark leading-tight">{a.title}</h1>
            {a.excerpt && <p className="mt-4 text-brand-bark-2 text-lg leading-relaxed">{a.excerpt}</p>}
            {a.cover_image && (
                <div className="mt-8 aspect-[16/9] overflow-hidden rounded-md">
                    <img src={a.cover_image} alt={a.title} className="h-full w-full object-cover" />
                </div>
            )}
            <div className="mt-10 prose-hf whitespace-pre-wrap">{a.body}</div>
            {a.references && (
                <div className="mt-10 hairline pt-6">
                    <div className="eyebrow">References</div>
                    <div className="mt-2 text-sm text-brand-bark-2 whitespace-pre-wrap">{a.references}</div>
                </div>
            )}
            <div className="mt-12 flex flex-wrap gap-3">
                <Link to={`/learn/${a.category_slug}`} className="btn-outline">More in {a.category_slug}</Link>
                <Link to="/shop" className="btn-primary">Explore Honey</Link>
            </div>
        </article>
    );
}
