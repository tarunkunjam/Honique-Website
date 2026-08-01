import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { QrCode } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

export function TraceLanding() {
    usePageMeta({ title: "Trace Your Honey" });
    const [code, setCode] = useState("");
    const nav = useNavigate();
    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-14 md:py-20 max-w-3xl">
                    <div className="eyebrow">Trace</div>
                    <h1 className="mt-3 font-display text-4xl md:text-6xl leading-tight text-brand-bark">Know your honey.</h1>
                    <p className="mt-5 text-brand-bark-2 text-lg">Enter a batch code to see the floral source, general region, harvest period and — where known — the bee species behind your jar.</p>
                    <form onSubmit={(e) => { e.preventDefault(); if (code.trim()) nav(`/trace/${code.trim()}`); }} className="mt-8 flex gap-2 max-w-md">
                        <input data-testid="trace-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. HF-DEMO-001" className="flex-1 h-12 px-4 rounded-md border border-brand-border bg-white" />
                        <button data-testid="trace-submit" className="btn-primary">Trace</button>
                    </form>
                    <p className="mt-4 text-xs text-brand-bark-2">Try <button className="underline underline-offset-2" onClick={() => nav("/trace/HF-DEMO-001")}>HF-DEMO-001</button> to see a demo batch page.</p>
                </div>
            </section>
            <section className="container-hf py-14 grid md:grid-cols-3 gap-5">
                <div className="hf-card p-6 bg-white">
                    <QrCode className="h-6 w-6 text-brand-moss" />
                    <div className="mt-3 font-display text-xl text-brand-bark">Batch code on the jar</div>
                    <p className="mt-2 text-sm text-brand-bark-2">Every future bottle will carry a batch code so you can trace exactly where your honey came from.</p>
                </div>
                <div className="hf-card p-6 bg-white">
                    <div className="eyebrow">Public transparency</div>
                    <div className="mt-2 font-display text-xl text-brand-bark">See the source</div>
                    <p className="mt-2 text-sm text-brand-bark-2">Floral source, general region, harvest period, bee species where known — no marketing spin.</p>
                </div>
                <div className="hf-card p-6 bg-white">
                    <div className="eyebrow">Editable, not invented</div>
                    <div className="mt-2 font-display text-xl text-brand-bark">Only what we can verify</div>
                    <p className="mt-2 text-sm text-brand-bark-2">Details we don't yet have appear as placeholders — we won't invent facts.</p>
                </div>
            </section>
        </div>
    );
}

export function TraceDetail() {
    const { code } = useParams();
    usePageMeta({ title: `Trace ${code}` });
    const [data, setData] = useState(null);
    useEffect(() => { setData(null); api.get(`/trace/${code}`).then(({ data }) => setData(data)).catch(() => setData(false)); }, [code]);

    if (data === false) return (
        <div className="container-hf py-24 text-center">
            <div className="eyebrow">Batch not found</div>
            <h1 className="mt-3 font-display text-3xl text-brand-bark">We couldn't find that batch.</h1>
            <p className="mt-2 text-brand-bark-2">Please check the code on your jar.</p>
            <Link to="/trace" className="btn-outline mt-6 inline-flex">Back to Trace</Link>
        </div>
    );
    if (!data) return <div className="container-hf py-24 text-brand-bark-2">Loading…</div>;

    const { batch, product, flora, bee, related_articles } = data;

    return (
        <div>
            <section className="bg-brand-sand/60 border-b border-brand-border">
                <div className="container-hf py-12 md:py-16">
                    <Link to="/trace" className="text-xs text-brand-bark-2 hover:text-brand-moss">← Trace</Link>
                    <div className="mt-4 flex flex-wrap items-end gap-6 justify-between">
                        <div>
                            <div className="eyebrow">Batch</div>
                            <div className="font-mono text-2xl text-brand-bark mt-1">{batch.batch_code}</div>
                            <h1 className="mt-4 font-display text-4xl md:text-5xl text-brand-bark">{product?.name || "Honey"}</h1>
                        </div>
                        {product && (
                            <Link to={`/honey/${product.slug}`} className="btn-primary">View product</Link>
                        )}
                    </div>
                </div>
            </section>
            <section className="container-hf py-12 grid md:grid-cols-3 gap-6">
                <FieldCard l="Harvest period" v={batch.harvest_period} />
                <FieldCard l="Region" v={batch.general_region} />
                <FieldCard l="Packed" v={batch.packed_date} />
                <FieldCard l="Harvesting approach" v={batch.harvesting_approach} className="md:col-span-2" />
                <FieldCard l="Characteristics" v={batch.characteristics} />
                <FieldCard l="Lab / testing" v={batch.lab_note} className="md:col-span-3" />
            </section>

            {(flora || bee) && (
                <section className="container-hf pb-12 grid md:grid-cols-2 gap-6">
                    {flora && (
                        <Link to={`/learn/flora/${flora.slug}`} className="hf-card overflow-hidden bg-white group">
                            <div className="grid grid-cols-3">
                                <div className="aspect-square bg-brand-sand overflow-hidden col-span-1">
                                    {flora.images?.[0] && <img src={flora.images[0]} alt={flora.common_name} className="h-full w-full object-cover" />}
                                </div>
                                <div className="col-span-2 p-5">
                                    <div className="eyebrow">Floral source</div>
                                    <div className="mt-2 font-display text-2xl text-brand-bark">{flora.common_name}</div>
                                    {flora.scientific_name && <div className="italic text-xs text-brand-bark-2">{flora.scientific_name}</div>}
                                    <p className="mt-3 text-sm text-brand-bark-2 line-clamp-3">{flora.description}</p>
                                </div>
                            </div>
                        </Link>
                    )}
                    {bee && (
                        <Link to={`/learn/bees/${bee.slug}`} className="hf-card overflow-hidden bg-white group">
                            <div className="grid grid-cols-3">
                                <div className="aspect-square bg-brand-sand overflow-hidden col-span-1">
                                    {bee.images?.[0] && <img src={bee.images[0]} alt={bee.common_name} className="h-full w-full object-cover" />}
                                </div>
                                <div className="col-span-2 p-5">
                                    <div className="eyebrow">Bee species</div>
                                    <div className="mt-2 font-display text-2xl text-brand-bark">{bee.common_name}</div>
                                    <div className="italic text-xs text-brand-bark-2">{bee.scientific_name}</div>
                                    <p className="mt-3 text-sm text-brand-bark-2 line-clamp-3">{bee.managed_vs_wild}</p>
                                </div>
                            </div>
                        </Link>
                    )}
                </section>
            )}

            {batch.story && (
                <section className="container-hf pb-12 max-w-3xl">
                    <div className="eyebrow">Batch story</div>
                    <div className="mt-3 prose-hf whitespace-pre-wrap">{batch.story}</div>
                </section>
            )}

            {batch.media?.length ? (
                <section className="container-hf pb-14">
                    <div className="eyebrow">From the field</div>
                    <div className="mt-4 grid md:grid-cols-3 gap-4">
                        {batch.media.map((m, i) => (
                            <div key={i} className="aspect-[4/3] overflow-hidden rounded-md bg-brand-sand">
                                <img src={m} alt={`Batch media ${i + 1}`} className="h-full w-full object-cover" />
                            </div>
                        ))}
                    </div>
                </section>
            ) : null}

            {related_articles?.length ? (
                <section className="bg-brand-sand/50 py-14">
                    <div className="container-hf">
                        <div className="eyebrow">Learn more</div>
                        <div className="mt-6 grid md:grid-cols-3 gap-5">
                            {related_articles.map((a) => (
                                <Link key={a._id} to={`/learn/${a.category_slug}/${a.slug}`} className="hf-card p-5 bg-white hover:-translate-y-0.5 transition-transform">
                                    <div className="eyebrow">{a.category_slug}</div>
                                    <div className="mt-2 font-display text-lg text-brand-bark">{a.title}</div>
                                    {a.excerpt && <p className="mt-2 text-sm text-brand-bark-2 line-clamp-2">{a.excerpt}</p>}
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            ) : null}
        </div>
    );
}

function FieldCard({ l, v, className = "" }) {
    return (
        <div className={`hf-card p-5 bg-white ${className}`}>
            <div className="eyebrow">{l}</div>
            <div className="mt-2 text-brand-bark-2 text-[15px] whitespace-pre-wrap">{v || "[Placeholder — Honique Farms to provide]"}</div>
        </div>
    );
}
