import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";

export default function LearnCategory() {
    const { category } = useParams();
    const [articles, setArticles] = useState(null);
    const [meta, setMeta] = useState(null);

    useEffect(() => {
        setArticles(null);
        api.get(`/learn/articles?category=${category}`).then(({ data }) => setArticles(data)).catch(() => setArticles([]));
        api.get("/learn/categories").then(({ data }) => setMeta(data.find(c => c.slug === category)));
    }, [category]);

    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-12 md:py-16 max-w-4xl">
                    <Link to="/learn" className="text-xs text-brand-bark-2 hover:text-brand-moss">← Learn</Link>
                    <div className="eyebrow mt-3">Category</div>
                    <h1 className="mt-2 font-display text-4xl md:text-5xl text-brand-bark">{meta?.name || category}</h1>
                    {meta?.description && <p className="mt-4 text-brand-bark-2">{meta.description}</p>}
                </div>
            </section>
            <section className="container-hf py-12">
                {articles === null ? (
                    <div className="grid md:grid-cols-3 gap-5">
                        {[...Array(6)].map((_, i) => <div key={i} className="hf-card aspect-[4/3] bg-brand-sand animate-pulse" />)}
                    </div>
                ) : articles.length === 0 ? (
                    <div className="text-center py-16">
                        <div className="font-display text-2xl text-brand-bark">Articles coming soon.</div>
                        <p className="mt-2 text-brand-bark-2">More content is being reviewed and will be published here.</p>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-3 gap-5">
                        {articles.map((a) => (
                            <Link key={a._id} to={`/learn/${a.category_slug}/${a.slug}`} className="group hf-card overflow-hidden bg-white transition-transform hover:-translate-y-0.5">
                                {a.cover_image && (
                                    <div className="aspect-[16/10] overflow-hidden bg-brand-sand">
                                        <img src={a.cover_image} alt={a.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                                    </div>
                                )}
                                <div className="p-5">
                                    <div className="text-[11px] uppercase tracking-[0.2em] text-brand-moss">{a.category_slug}</div>
                                    <h3 className="mt-2 font-display text-xl text-brand-bark leading-snug">{a.title}</h3>
                                    {a.excerpt && <p className="mt-2 text-sm text-brand-bark-2 line-clamp-2">{a.excerpt}</p>}
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
