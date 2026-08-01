import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";

export function FloraList() {
    const [items, setItems] = useState(null);
    useEffect(() => { api.get("/learn/flora").then(({ data }) => setItems(data)).catch(() => setItems([])); }, []);
    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-12 md:py-16 max-w-4xl">
                    <Link to="/learn" className="text-xs text-brand-bark-2 hover:text-brand-moss">← Learn</Link>
                    <div className="eyebrow mt-3">Encyclopedia</div>
                    <h1 className="mt-2 font-display text-4xl md:text-5xl text-brand-bark">Floral Sources</h1>
                    <p className="mt-3 text-brand-bark-2 max-w-2xl">Plants that shape our honeys. When a source is abundant, its character may show up in the jar.</p>
                </div>
            </section>
            <section className="container-hf py-12 grid md:grid-cols-3 gap-5">
                {items === null ? [...Array(6)].map((_, i) => <div key={i} className="hf-card aspect-[4/3] bg-brand-sand animate-pulse" />) : items.map((f) => (
                    <Link key={f._id} to={`/learn/flora/${f.slug}`} className="group hf-card overflow-hidden bg-white transition-transform hover:-translate-y-0.5">
                        <div className="aspect-[4/3] overflow-hidden bg-brand-sand">
                            {f.images?.[0] && <img src={f.images[0]} alt={f.common_name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
                        </div>
                        <div className="p-5">
                            <div className="font-display text-xl text-brand-bark">{f.common_name}</div>
                            {f.scientific_name && <div className="text-xs italic text-brand-bark-2 mt-0.5">{f.scientific_name}</div>}
                        </div>
                    </Link>
                ))}
            </section>
        </div>
    );
}

export function FloraDetail() {
    const { slug } = useParams();
    const [f, setF] = useState(null);
    useEffect(() => { api.get(`/learn/flora/${slug}`).then(({ data }) => setF(data)).catch(() => setF(false)); }, [slug]);
    if (f === false) return <div className="container-hf py-24 text-center"><div className="font-display text-3xl text-brand-bark">Not found</div></div>;
    if (!f) return <div className="container-hf py-24 text-brand-bark-2">Loading…</div>;
    return (
        <div className="container-hf py-12 max-w-4xl">
            <Link to="/learn/flora" className="text-xs text-brand-bark-2 hover:text-brand-moss">← Floral Sources</Link>
            <div className="mt-4 grid md:grid-cols-2 gap-8">
                <div className="aspect-[4/3] overflow-hidden rounded-md bg-brand-sand">
                    {f.images?.[0] && <img src={f.images[0]} alt={f.common_name} className="h-full w-full object-cover" />}
                </div>
                <div>
                    <div className="eyebrow">Flora</div>
                    <h1 className="mt-2 font-display text-4xl text-brand-bark">{f.common_name}</h1>
                    {f.scientific_name && <div className="italic text-brand-bark-2 mt-1">{f.scientific_name}</div>}
                    <dl className="mt-6 space-y-3 text-sm">
                        <Row l="Flowering period" v={f.flowering_period} />
                        <Row l="Geographic occurrence" v={f.geographic_occurrence} />
                        <Row l="Why bees visit" v={f.why_bees_visit} />
                        <Row l="Honey characteristics" v={f.honey_characteristics_note} />
                    </dl>
                </div>
            </div>
            {f.description && <div className="mt-10 prose-hf max-w-3xl">{f.description}</div>}
            {f.related_product_slugs?.length ? (
                <div className="mt-8">
                    <div className="eyebrow">Related honeys</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {f.related_product_slugs.map(s => (
                            <Link key={s} to={`/honey/${s}`} className="px-3 py-1.5 rounded-full border border-brand-border text-sm hover:bg-brand-sand">{s.replace(/-/g, " ")}</Link>
                        ))}
                    </div>
                </div>
            ) : null}
        </div>
    );
}

function Row({ l, v }) {
    return (
        <div className="grid grid-cols-3 gap-3">
            <dt className="eyebrow">{l}</dt>
            <dd className="col-span-2 text-brand-bark-2">{v || "[Placeholder]"}</dd>
        </div>
    );
}
