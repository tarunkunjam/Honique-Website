import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function Myths() {
    const [items, setItems] = useState([]);
    useEffect(() => { api.get("/learn/myths").then(({ data }) => setItems(data)).catch(() => {}); }, []);
    return (
        <div>
            <section className="bg-brand-moss text-brand-bone py-16 md:py-24">
                <div className="container-hf max-w-4xl">
                    <div className="text-[11px] uppercase tracking-[0.24em] font-semibold text-brand-amber">Bee Truths</div>
                    <h1 className="mt-3 font-display text-4xl md:text-6xl leading-tight text-brand-bone">Myths & Facts</h1>
                    <p className="mt-4 text-brand-bone/85 max-w-2xl">Common misconceptions about honey and bees, gently corrected.</p>
                </div>
            </section>
            <section className="container-hf py-14 grid md:grid-cols-2 gap-5">
                {items.map((m) => (
                    <div key={m._id} className="hf-card p-6 bg-white">
                        <div className="text-[11px] uppercase tracking-[0.2em] text-brand-amber">Myth</div>
                        <div className="mt-1 font-display text-xl text-brand-bark leading-snug">{m.myth}</div>
                        <div className="mt-4 text-[11px] uppercase tracking-[0.2em] text-brand-moss">Fact</div>
                        <div className="mt-1 text-brand-bark-2 leading-relaxed">{m.fact}</div>
                        <div className="mt-3 text-[10px] uppercase tracking-[0.2em] text-brand-bark-2/70">{m.category}</div>
                    </div>
                ))}
            </section>
        </div>
    );
}
