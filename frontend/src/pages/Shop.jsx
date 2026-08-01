import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { usePageMeta } from "@/hooks/usePageMeta";

const TYPES = [
    { key: "", label: "All" },
    { key: "wild", label: "Wild" },
    { key: "monofloral", label: "Monofloral" },
    { key: "multifloral", label: "Multifloral" },
    { key: "apiary", label: "Apiary" },
];

export default function Shop() {
    usePageMeta({ title: "Shop" });
    const [params, setParams] = useSearchParams();
    const type = params.get("type") || "";
    const [items, setItems] = useState(null);

    useEffect(() => {
        const query = new URLSearchParams();
        if (type) query.set("honey_type", type);
        api.get(`/products?${query.toString()}`).then(({ data }) => setItems(data)).catch(() => setItems([]));
    }, [type]);

    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-14 md:py-20">
                    <div className="eyebrow">Shop</div>
                    <h1 className="mt-3 font-display text-4xl md:text-5xl lg:text-6xl leading-[1.05] text-brand-bark max-w-3xl">Explore our honeys, floral by floral.</h1>
                    <p className="mt-5 max-w-2xl text-brand-bark-2">Every jar carries the character of the flowers, forests and bees behind it. Choose by floral source or by honey type.</p>
                    <div className="mt-8 flex flex-wrap gap-2" data-testid="shop-filters">
                        {TYPES.map((t) => (
                            <button
                                key={t.key || "all"}
                                data-testid={`shop-filter-${t.key || "all"}`}
                                onClick={() => setParams(t.key ? { type: t.key } : {})}
                                className={`px-4 py-2 rounded-full border text-sm transition-colors ${
                                    type === t.key
                                        ? "bg-brand-bark text-brand-bone border-brand-bark"
                                        : "bg-transparent text-brand-bark border-brand-border hover:bg-brand-sand"
                                }`}
                            >{t.label}</button>
                        ))}
                    </div>
                </div>
            </section>
            <section className="container-hf py-12">
                {items === null ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                        {[...Array(8)].map((_, i) => <div key={i} className="hf-card aspect-[4/5] bg-brand-sand animate-pulse" />)}
                    </div>
                ) : items.length === 0 ? (
                    <div className="text-center py-24">
                        <div className="font-display text-2xl text-brand-bark">No products match this filter.</div>
                        <button data-testid="shop-reset" className="btn-outline mt-6" onClick={() => setParams({})}>Clear filter</button>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5" data-testid="shop-grid">
                        {items.map(p => <ProductCard key={p._id} p={p} />)}
                    </div>
                )}
            </section>
        </div>
    );
}
