import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";

export function BeesList() {
    const [items, setItems] = useState(null);
    useEffect(() => { api.get("/learn/bees").then(({ data }) => setItems(data)).catch(() => setItems([])); }, []);
    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-12 md:py-16 max-w-4xl">
                    <Link to="/learn" className="text-xs text-brand-bark-2 hover:text-brand-moss">← Learn</Link>
                    <div className="eyebrow mt-3">Encyclopedia</div>
                    <h1 className="mt-2 font-display text-4xl md:text-5xl text-brand-bark">Bee Species</h1>
                    <p className="mt-3 text-brand-bark-2 max-w-2xl">Not every bee lives in a box. Some are wild, open-nesting species that cannot be kept in hives.</p>
                </div>
            </section>
            <section className="container-hf py-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
                {items === null ? [...Array(4)].map((_, i) => <div key={i} className="hf-card aspect-[4/5] bg-brand-sand animate-pulse" />) : items.map((b) => (
                    <Link key={b._id} to={`/learn/bees/${b.slug}`} className="group hf-card overflow-hidden bg-white transition-transform hover:-translate-y-0.5">
                        <div className="aspect-[4/5] overflow-hidden bg-brand-sand">
                            {b.images?.[0] && <img src={b.images[0]} alt={b.common_name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
                        </div>
                        <div className="p-5">
                            <div className="font-display text-xl text-brand-bark">{b.common_name}</div>
                            <div className="text-xs italic text-brand-bark-2 mt-0.5">{b.scientific_name}</div>
                        </div>
                    </Link>
                ))}
            </section>
        </div>
    );
}

export function BeeDetail() {
    const { slug } = useParams();
    const [b, setB] = useState(null);
    useEffect(() => { api.get(`/learn/bees/${slug}`).then(({ data }) => setB(data)).catch(() => setB(false)); }, [slug]);
    if (b === false) return <div className="container-hf py-24 text-center"><div className="font-display text-3xl text-brand-bark">Not found</div></div>;
    if (!b) return <div className="container-hf py-24 text-brand-bark-2">Loading…</div>;
    return (
        <div className="container-hf py-12 max-w-4xl">
            <Link to="/learn/bees" className="text-xs text-brand-bark-2 hover:text-brand-moss">← Bee Species</Link>
            <div className="mt-4 grid md:grid-cols-2 gap-8">
                <div className="aspect-[4/3] overflow-hidden rounded-md bg-brand-sand">
                    {b.images?.[0] && <img src={b.images[0]} alt={b.common_name} className="h-full w-full object-cover" />}
                </div>
                <div>
                    <div className="eyebrow">Bee</div>
                    <h1 className="mt-2 font-display text-4xl text-brand-bark">{b.common_name}</h1>
                    <div className="italic text-brand-bark-2 mt-1">{b.scientific_name}</div>
                    <dl className="mt-6 space-y-3 text-sm">
                        <Row l="Appearance" v={b.appearance} />
                        <Row l="Distribution" v={b.distribution} />
                        <Row l="Nesting" v={b.nesting_behaviour} />
                        <Row l="Managed vs Wild" v={b.managed_vs_wild} />
                        <Row l="Honey production" v={b.honey_production_note} />
                        <Row l="Ecological role" v={b.ecological_role} />
                        <Row l="Limitations" v={b.limitations} />
                    </dl>
                </div>
            </div>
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
