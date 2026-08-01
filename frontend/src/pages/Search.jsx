import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

export default function Search() {
    const [params] = useSearchParams();
    const q = params.get("q") || "";
    const [r, setR] = useState(null);
    useEffect(() => {
        if (!q) return;
        setR(null);
        api.get(`/search?q=${encodeURIComponent(q)}`).then(({ data }) => setR(data)).catch(() => setR({}));
    }, [q]);
    return (
        <div className="container-hf py-12">
            <div className="eyebrow">Search</div>
            <h1 className="mt-2 font-display text-3xl md:text-4xl text-brand-bark">Results for “{q}”</h1>
            {!q && <p className="mt-2 text-brand-bark-2">Try a keyword like "tulasi", "crystallization" or "apis cerana".</p>}
            {q && r === null && <div className="mt-8 text-brand-bark-2">Searching…</div>}
            {r && (
                <div className="mt-8 space-y-14">
                    <Section title="Honey" empty="No products.">
                        {r.products?.length ? (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                                {r.products.map(p => <ProductCard key={p._id} p={p} />)}
                            </div>
                        ) : null}
                    </Section>
                    <Section title="Articles" empty="No articles.">
                        {r.articles?.length ? (
                            <ul className="grid md:grid-cols-3 gap-5">
                                {r.articles.map(a => (
                                    <li key={a._id}>
                                        <Link to={`/learn/${a.category_slug}/${a.slug}`} className="hf-card p-5 block bg-white">
                                            <div className="eyebrow">{a.category_slug}</div>
                                            <div className="mt-2 font-display text-lg text-brand-bark">{a.title}</div>
                                            {a.excerpt && <p className="mt-2 text-sm text-brand-bark-2 line-clamp-2">{a.excerpt}</p>}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : null}
                    </Section>
                    <Section title="Flora" empty="No flora.">
                        {r.flora?.length ? (
                            <ul className="grid md:grid-cols-4 gap-5">
                                {r.flora.map(f => (
                                    <li key={f._id}><Link to={`/learn/flora/${f.slug}`} className="hf-card p-5 block bg-white">{f.common_name}</Link></li>
                                ))}
                            </ul>
                        ) : null}
                    </Section>
                    <Section title="Bees" empty="No bees.">
                        {r.bees?.length ? (
                            <ul className="grid md:grid-cols-4 gap-5">
                                {r.bees.map(b => (
                                    <li key={b._id}><Link to={`/learn/bees/${b.slug}`} className="hf-card p-5 block bg-white">{b.common_name}</Link></li>
                                ))}
                            </ul>
                        ) : null}
                    </Section>
                </div>
            )}
        </div>
    );
}

function Section({ title, empty, children }) {
    return (
        <section>
            <div className="eyebrow">{title}</div>
            <div className="mt-4">
                {children || <div className="text-brand-bark-2 text-sm">{empty}</div>}
            </div>
        </section>
    );
}
