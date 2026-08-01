import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { BookOpen } from "lucide-react";

export default function Learn() {
    const [cats, setCats] = useState([]);
    const [articles, setArticles] = useState([]);
    useEffect(() => {
        api.get("/learn/categories").then(({ data }) => setCats(data)).catch(() => {});
        api.get("/learn/articles?featured=true").then(({ data }) => setArticles(data)).catch(() => {});
    }, []);
    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-14 md:py-20 max-w-4xl">
                    <div className="eyebrow">Learn</div>
                    <h1 className="mt-3 font-display text-4xl md:text-6xl leading-[1.05] text-brand-bark">A quiet library about honey, bees and the work behind them.</h1>
                    <p className="mt-6 text-brand-bark-2 max-w-2xl">
                        Curated, evidence-based educational content. What is scientific, what is our experience,
                        and what is specific to a Honique Farms batch — always clearly labelled.
                    </p>
                </div>
            </section>

            {/* Categories */}
            <section className="container-hf py-14">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {cats.map((c) => (
                        <Link key={c.slug} to={`/learn/${c.slug}`} data-testid={`learn-cat-${c.slug}`} className="hf-card p-6 bg-white hover:-translate-y-0.5 transition-transform">
                            <div className="flex items-start gap-4">
                                <div className="mt-1 text-brand-moss"><BookOpen className="h-5 w-5" /></div>
                                <div>
                                    <div className="font-display text-2xl text-brand-bark">{c.name}</div>
                                    <div className="mt-2 text-sm text-brand-bark-2">{c.description}</div>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Featured */}
            <section className="bg-brand-sand/50 py-14">
                <div className="container-hf">
                    <div className="eyebrow">Featured Articles</div>
                    <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark">Where to start.</h2>
                    <div className="mt-8 grid md:grid-cols-3 gap-5">
                        {articles.slice(0, 6).map((a) => (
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
                </div>
            </section>

            {/* Encyclopedias */}
            <section className="container-hf py-14 grid md:grid-cols-3 gap-5">
                <Link to="/learn/flora" data-testid="ency-flora" className="hf-card p-6 bg-white hover:-translate-y-0.5 transition-transform">
                    <div className="eyebrow">Encyclopedia</div>
                    <div className="mt-2 font-display text-2xl text-brand-bark">Floral Sources</div>
                    <p className="mt-2 text-sm text-brand-bark-2">Tulasi, Mahua, Karanj, wild-forest flora and more.</p>
                </Link>
                <Link to="/learn/bees" data-testid="ency-bees" className="hf-card p-6 bg-white hover:-translate-y-0.5 transition-transform">
                    <div className="eyebrow">Encyclopedia</div>
                    <div className="mt-2 font-display text-2xl text-brand-bark">Bee Species</div>
                    <p className="mt-2 text-sm text-brand-bark-2">Apis cerana, Apis mellifera, Apis dorsata, Apis florea.</p>
                </Link>
                <Link to="/learn/myths" data-testid="ency-myths" className="hf-card p-6 bg-white hover:-translate-y-0.5 transition-transform">
                    <div className="eyebrow">Truths</div>
                    <div className="mt-2 font-display text-2xl text-brand-bark">Myths & Facts</div>
                    <p className="mt-2 text-sm text-brand-bark-2">Common misconceptions, gently corrected.</p>
                </Link>
            </section>
        </div>
    );
}
