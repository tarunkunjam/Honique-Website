import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, money } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { ArrowRight } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

const HERO_IMG = "https://images.unsplash.com/photo-1573697610008-4c72b4e9508f?crop=entropy&cs=srgb&fm=jpg&w=1800&q=85";
const APIARY_IMG = "https://images.unsplash.com/photo-1783089421912-325977d28a9f?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";
const BEE_IMG = "https://images.pexels.com/photos/31853362/pexels-photo-31853362.jpeg?auto=compress&cs=tinysrgb&w=1400";
const FOREST_IMG = "https://images.unsplash.com/photo-1777377372424-279010baea36?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";

export default function Home() {
    usePageMeta({ title: "Shop • Learn • Trace" });
    const [featured, setFeatured] = useState([]);
    const [articles, setArticles] = useState([]);
    const [myths, setMyths] = useState([]);

    useEffect(() => {
        api.get("/products?featured=true").then(({ data }) => setFeatured(data)).catch(() => {});
        api.get("/learn/articles?featured=true").then(({ data }) => setArticles(data)).catch(() => {});
        api.get("/learn/myths").then(({ data }) => setMyths(data.slice(0, 4))).catch(() => {});
    }, []);

    return (
        <div>
            {/* HERO */}
            <section className="relative overflow-hidden">
                <div className="grid md:grid-cols-12 min-h-[75vh]">
                    <div className="md:col-span-6 flex items-center px-6 sm:px-10 lg:px-16 py-16 md:py-24 order-2 md:order-1">
                        <div className="max-w-xl animate-fade-up">
                            <div className="eyebrow" data-testid="hero-eyebrow">Apiculture • Organic Farming • Sustainability</div>
                            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.05] tracking-tight text-brand-bark">
                                Honey shaped by <em className="italic text-brand-moss">flowers, forests</em> and <em className="italic text-brand-moss">bees.</em>
                            </h1>
                            <p className="mt-6 text-brand-bark-2 text-[15px] leading-relaxed max-w-lg">
                                Responsibly sourced wild forest honey and thoughtful apiary honey. Understand what you taste, meet the bees behind it, and trace your bottle back to the flower.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <Link to="/shop" data-testid="hero-cta-shop" className="btn-primary">Shop Honey <ArrowRight className="h-4 w-4" /></Link>
                                <Link to="/learn/honey" data-testid="hero-cta-learn" className="btn-outline">Discover Our Honey</Link>
                            </div>
                            <div className="mt-10 grid grid-cols-3 gap-6 max-w-md">
                                <div>
                                    <div className="font-display text-3xl text-brand-moss">Shop</div>
                                    <div className="text-xs text-brand-bark-2 mt-1">Honeys, thoughtfully sourced</div>
                                </div>
                                <div>
                                    <div className="font-display text-3xl text-brand-moss">Learn</div>
                                    <div className="text-xs text-brand-bark-2 mt-1">Bees, flora, apiculture</div>
                                </div>
                                <div>
                                    <div className="font-display text-3xl text-brand-moss">Trace</div>
                                    <div className="text-xs text-brand-bark-2 mt-1">Know your honey's story</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="md:col-span-6 relative order-1 md:order-2 min-h-[42vh] md:min-h-[75vh]">
                        <img src={HERO_IMG} alt="Honey dripping from a wooden dipper onto honeycomb" className="absolute inset-0 h-full w-full object-cover" />
                        <div className="absolute inset-0 grain" />
                        <div className="absolute bottom-6 right-6 bg-brand-bone/90 backdrop-blur px-4 py-3 rounded-sm border border-brand-border max-w-[280px]">
                            <div className="eyebrow text-brand-moss">Our Philosophy</div>
                            <div className="mt-1 font-display text-lg text-brand-bark leading-snug">Harvest Honey. Preserve the Colony.</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* FEATURED */}
            <section className="container-hf py-20">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <div className="eyebrow">Featured Honeys</div>
                        <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark">Every jar has a floral story.</h2>
                    </div>
                    <Link to="/shop" className="hidden sm:inline-flex btn-ghost">View all <ArrowRight className="h-4 w-4" /></Link>
                </div>
                {featured.length === 0 ? (
                    <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-5">
                        {[...Array(4)].map((_, i) => <div key={i} className="hf-card aspect-[4/5] bg-brand-sand animate-pulse" />)}
                    </div>
                ) : (
                    <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-5">
                        {featured.map(p => <ProductCard key={p._id} p={p} />)}
                    </div>
                )}
            </section>

            {/* FLOWER TO HIVE */}
            <section className="bg-brand-sand/60 py-20">
                <div className="container-hf">
                    <div className="grid md:grid-cols-12 gap-10 items-center">
                        <div className="md:col-span-5">
                            <div className="eyebrow">From Flower to Hive</div>
                            <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark leading-tight">
                                Bees collect nectar. Not flavour.
                            </h2>
                            <p className="mt-5 prose-hf">Floral-source honey reflects what's blooming when bees forage. When Tulasi predominates, the harvest may carry Tulasi's character. Nothing is added — the flowers, the bees and the season shape the jar.</p>
                            <Link to="/learn/honey/how-honey-is-made" className="btn-outline mt-3">How honey is made</Link>
                        </div>
                        <div className="md:col-span-7">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {["Flowers", "Nectar", "Foraging Bees", "Ripened Honey"].map((label, i) => (
                                    <div key={label} className="hf-card p-4 md:p-5">
                                        <div className="font-mono text-xs text-brand-moss">0{i+1}</div>
                                        <div className="font-display text-xl text-brand-bark mt-2">{label}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* WHY APICULTURE */}
            <section className="container-hf py-20 grid md:grid-cols-12 gap-10">
                <div className="md:col-span-7 relative aspect-[4/3] md:aspect-auto md:min-h-[520px] overflow-hidden rounded-md">
                    <img src={APIARY_IMG} alt="Apiary in a forest" className="absolute inset-0 h-full w-full object-cover" />
                </div>
                <div className="md:col-span-5 flex flex-col justify-center">
                    <div className="eyebrow">Why Honique Farms prefers apiculture</div>
                    <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark leading-tight">Sustainability isn't achieved by owning bee boxes. It comes from how colonies are managed.</h2>
                    <p className="mt-5 prose-hf">Wild honey isn't automatically destructive. Apiculture isn't automatically sustainable. What matters is the method — protecting brood, respecting food reserves, and preserving reusable comb.</p>
                    <div className="flex flex-wrap gap-3">
                        <Link to="/sustainability" className="btn-primary">Our approach</Link>
                        <Link to="/learn/challenges/beekeeping-challenges" className="btn-outline">The challenges we don't see</Link>
                    </div>
                </div>
            </section>

            {/* MYTHS */}
            <section className="bg-brand-moss text-brand-bone py-20 relative overflow-hidden">
                <div className="container-hf">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <div className="text-[11px] uppercase tracking-[0.24em] font-semibold text-brand-amber">Bee Truths</div>
                            <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bone">Myths, gently corrected.</h2>
                        </div>
                        <Link to="/learn/myths" className="hidden sm:inline-flex text-sm text-brand-bone hover:text-brand-amber transition-colors">Read them all <ArrowRight className="h-4 w-4 ml-1 inline" /></Link>
                    </div>
                    <div className="mt-10 grid md:grid-cols-2 gap-5">
                        {myths.map((m) => (
                            <div key={m._id} className="border border-white/15 rounded-md p-6">
                                <div className="text-[11px] uppercase tracking-[0.2em] text-brand-amber">Myth</div>
                                <div className="mt-1 font-display text-xl leading-snug">{m.myth}</div>
                                <div className="mt-4 text-[11px] uppercase tracking-[0.2em] text-brand-amber">Fact</div>
                                <div className="mt-1 text-sm leading-relaxed text-brand-bone/90">{m.fact}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* TRACE */}
            <section className="container-hf py-20 grid md:grid-cols-12 gap-10 items-center">
                <div className="md:col-span-6">
                    <div className="eyebrow">Trace Your Honey</div>
                    <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark leading-tight">Every batch tells its own story.</h2>
                    <p className="mt-5 prose-hf">Enter a batch code to see the floral source, general region, harvest period and the bee species where known. Transparency is a feature, not a footnote.</p>
                    <TraceForm />
                </div>
                <div className="md:col-span-6 relative aspect-[4/3] overflow-hidden rounded-md">
                    <img src={BEE_IMG} alt="Bee on a flower" className="absolute inset-0 h-full w-full object-cover" />
                </div>
            </section>

            {/* LEARN articles */}
            <section className="bg-brand-sand/50 py-20">
                <div className="container-hf">
                    <div className="flex items-end justify-between gap-4">
                        <div>
                            <div className="eyebrow">Learn</div>
                            <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark">Understand what you're tasting.</h2>
                        </div>
                        <Link to="/learn" className="hidden sm:inline-flex btn-ghost">Explore Learn <ArrowRight className="h-4 w-4" /></Link>
                    </div>
                    <div className="mt-10 grid md:grid-cols-3 gap-5">
                        {articles.slice(0, 3).map((a) => (
                            <Link key={a._id} to={`/learn/${a.category_slug}/${a.slug}`} className="group hf-card overflow-hidden bg-white transition-transform duration-300 hover:-translate-y-0.5">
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

            {/* FINAL CTA */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0">
                    <img src={FOREST_IMG} alt="Forest" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-brand-bark/60" />
                </div>
                <div className="relative container-hf py-24 text-center">
                    <div className="text-[11px] uppercase tracking-[0.24em] text-brand-amber">Behind every jar</div>
                    <h2 className="mt-4 font-display text-4xl md:text-5xl text-brand-bone max-w-2xl mx-auto leading-[1.1]">From flower to hive. From hive to you.</h2>
                    <div className="mt-8 flex justify-center gap-3 flex-wrap">
                        <Link to="/shop" className="btn-amber" data-testid="footer-cta-shop">Shop Honique Honey</Link>
                        <Link to="/our-story" className="btn-outline !border-brand-bone !text-brand-bone hover:!bg-brand-bone hover:!text-brand-bark">Our Story</Link>
                    </div>
                </div>
            </section>
        </div>
    );
}

function TraceForm() {
    const [code, setCode] = useState("");
    return (
        <form
            onSubmit={(e) => { e.preventDefault(); if (code.trim()) window.location.href = `/trace/${code.trim()}`; }}
            className="mt-6 flex gap-2 max-w-md"
        >
            <input
                data-testid="home-trace-input"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Batch code (e.g. HF-DEMO-001)"
                className="flex-1 h-12 px-4 rounded-md border border-brand-border bg-white text-brand-bark placeholder:text-brand-bark-2/60 focus:outline-none focus:border-brand-moss"
            />
            <button data-testid="home-trace-submit" type="submit" className="btn-primary">Trace</button>
        </form>
    );
}
