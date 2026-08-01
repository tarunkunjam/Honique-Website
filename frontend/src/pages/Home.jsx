import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, money } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { ArrowRight, Leaf, Search as SearchIcon, ShieldCheck, Sprout } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

const HERO_IMG = "https://images.unsplash.com/photo-1573697610008-4c72b4e9508f?crop=entropy&cs=srgb&fm=jpg&w=1800&q=85";
const APIARY_IMG = "https://images.unsplash.com/photo-1783089421912-325977d28a9f?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";
const BEE_IMG = "https://images.pexels.com/photos/31853362/pexels-photo-31853362.jpeg?auto=compress&cs=tinysrgb&w=1400";
const FLOWER_IMG = "https://images.pexels.com/photos/29562511/pexels-photo-29562511.jpeg?auto=compress&cs=tinysrgb&w=1400";
const FOREST_IMG = "https://images.unsplash.com/photo-1777377372424-279010baea36?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";

const JOURNEY = [
    { k: "Bees", d: "Free-foraging colonies." },
    { k: "Flora", d: "Whatever is blooming." },
    { k: "Harvest", d: "Colony-first." },
    { k: "Extraction", d: "Extractor or press." },
    { k: "Handling", d: "No intentional heating." },
    { k: "Bottle", d: "Glass. Tamper sealed." },
    { k: "Home", d: "Traceable to the batch." },
];

export default function Home() {
    usePageMeta({
        title: "Shop • Learn • Trace",
        description: "Honique Farms — apiculture, organic farming, sustainability. See where our honey comes from, meet the bees, understand the flora and trace your batch.",
    });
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
            {/* 1 · HERO */}
            <section className="relative overflow-hidden">
                <div className="grid md:grid-cols-12 min-h-[80vh]">
                    <div className="md:col-span-6 flex items-center px-6 sm:px-10 lg:px-16 py-16 md:py-24 order-2 md:order-1">
                        <div className="max-w-xl animate-fade-up">
                            <div className="eyebrow" data-testid="hero-eyebrow">Apiculture • Organic Farming • Sustainability</div>
                            <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.03] tracking-tight text-brand-bark">
                                Don't Just Trust the Label. <em className="italic text-brand-moss">See the Journey.</em>
                            </h1>
                            <p className="mt-6 text-brand-bark-2 text-[15px] leading-relaxed max-w-lg">
                                Honique Farms doesn't ask you to trust words on a label alone. See where our honey comes from — the bees, the flora, the harvest, the process — and trace your bottle back to its batch.
                            </p>
                            <div className="mt-8 flex flex-wrap gap-3">
                                <Link to="/shop" data-testid="hero-cta-shop" className="btn-primary">Shop Honey <ArrowRight className="h-4 w-4" /></Link>
                                <Link to="/learn" data-testid="hero-cta-learn" className="btn-outline">Explore the Journey</Link>
                                <Link to="/trace" data-testid="hero-cta-trace" className="btn-ghost">Trace Your Honey</Link>
                            </div>
                            <div className="mt-10 grid grid-cols-3 gap-6 max-w-md">
                                <div><div className="font-display text-3xl text-brand-moss">Shop</div><div className="text-xs text-brand-bark-2 mt-1">Real honey. Real prices.</div></div>
                                <div><div className="font-display text-3xl text-brand-moss">Learn</div><div className="text-xs text-brand-bark-2 mt-1">Bees, flora, apiculture.</div></div>
                                <div><div className="font-display text-3xl text-brand-moss">Trace</div><div className="text-xs text-brand-bark-2 mt-1">Batch-level transparency.</div></div>
                            </div>
                        </div>
                    </div>
                    <div className="md:col-span-6 relative order-1 md:order-2 min-h-[42vh] md:min-h-[80vh]">
                        <img src={HERO_IMG} alt="Honey and honeycomb on a wooden surface" className="absolute inset-0 h-full w-full object-cover" />
                        <div className="absolute inset-0 grain" />
                        <div className="absolute bottom-6 right-6 bg-brand-bone/90 backdrop-blur px-4 py-3 rounded-sm border border-brand-border max-w-[300px]">
                            <div className="eyebrow text-brand-moss">Honey campaign</div>
                            <div className="mt-1 font-display text-lg text-brand-bark leading-snug">Hive to Home.</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2 · CURRENT HONEY COLLECTION */}
            <section className="container-hf py-20">
                <div className="flex items-end justify-between gap-4">
                    <div>
                        <div className="eyebrow">Current honey collection</div>
                        <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark">Three honeys. Real information.</h2>
                    </div>
                    <Link to="/shop" className="hidden sm:inline-flex btn-ghost">View all <ArrowRight className="h-4 w-4" /></Link>
                </div>
                {featured.length === 0 ? (
                    <div className="mt-10 grid grid-cols-2 md:grid-cols-3 gap-5">
                        {[...Array(3)].map((_, i) => <div key={i} className="hf-card aspect-[4/5] bg-brand-sand animate-pulse" />)}
                    </div>
                ) : (
                    <div className="mt-10 grid grid-cols-2 md:grid-cols-3 gap-5" data-testid="home-featured-grid">
                        {featured.slice(0, 3).map(p => <ProductCard key={p._id} p={p} />)}
                    </div>
                )}
            </section>

            {/* 3 · WHY HONIQUE FARMS */}
            <section className="bg-brand-sand/60 py-20">
                <div className="container-hf">
                    <div className="eyebrow">Why Honique Farms</div>
                    <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark max-w-3xl">
                        Transparency isn't a marketing line. It's how we run the farm.
                    </h2>
                    <div className="mt-10 grid md:grid-cols-4 gap-5">
                        {[
                            [<ShieldCheck className="h-5 w-5 text-brand-moss" />, "Transparency", "We show what we know, what varies, and what we're still learning."],
                            [<Leaf className="h-5 w-5 text-brand-moss" />, "Responsible practices", "Colony-first apiculture. Selective wild harvesting — sometimes none at all."],
                            [<SearchIcon className="h-5 w-5 text-brand-moss" />, "Learn", "Bees, flora, honey and apiculture — the science and the everyday reality."],
                            [<Sprout className="h-5 w-5 text-brand-moss" />, "Traceability", "Batch codes link every jar to how it was produced."],
                        ].map(([icon, t, d]) => (
                            <div key={t} className="hf-card p-6 bg-white">
                                <div className="h-9 w-9 rounded-sm bg-brand-sand flex items-center justify-center">{icon}</div>
                                <div className="mt-4 font-display text-xl text-brand-bark">{t}</div>
                                <p className="mt-2 text-sm text-brand-bark-2 leading-relaxed">{d}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 4 · HIVE TO HOME */}
            <section className="container-hf py-20">
                <div className="eyebrow">Hive to Home</div>
                <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark max-w-3xl">
                    From flower to jar — the visible journey.
                </h2>
                <ol className="mt-10 grid grid-cols-2 md:grid-cols-7 gap-3">
                    {JOURNEY.map((step, i) => (
                        <li key={step.k} className="hf-card p-4 bg-white">
                            <div className="font-mono text-[11px] text-brand-moss">{String(i + 1).padStart(2, "0")}</div>
                            <div className="mt-2 font-display text-lg text-brand-bark leading-tight">{step.k}</div>
                            <div className="mt-1 text-xs text-brand-bark-2">{step.d}</div>
                        </li>
                    ))}
                </ol>
            </section>

            {/* 5 · NOT ALL HONEY IS THE SAME */}
            <section className="bg-brand-bark text-brand-bone py-20 relative overflow-hidden">
                <div className="absolute inset-0 opacity-25"><img src={FLOWER_IMG} alt="" className="h-full w-full object-cover" /></div>
                <div className="relative container-hf grid md:grid-cols-12 gap-10 items-center">
                    <div className="md:col-span-6">
                        <div className="text-[11px] uppercase tracking-[0.24em] font-semibold text-brand-amber">Natural variation</div>
                        <h2 className="mt-3 font-display text-3xl md:text-4xl leading-[1.1]">Not all honey is the same.<br />Even ours.</h2>
                        <p className="mt-5 text-brand-bone/85 max-w-lg">
                            Wild Forest Honey has no permanent colour, aroma, taste or texture. Variation depends on the floral source, the season, the weather and the environment. We treat that variation as an education — not a defect to hide.
                        </p>
                        <Link to="/learn/honey/not-all-honey-is-the-same" className="btn-amber mt-8 inline-flex">Read the article</Link>
                    </div>
                </div>
            </section>

            {/* 6 · MEET THE BEES / EXPLORE THE FLORA */}
            <section className="container-hf py-20 grid md:grid-cols-2 gap-6">
                <Link to="/learn/bees" className="relative group overflow-hidden rounded-md aspect-[4/3]">
                    <img src={BEE_IMG} alt="Bee" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                    <div className="absolute bottom-6 left-6 right-6 text-brand-bone">
                        <div className="eyebrow text-brand-amber">Meet the bees</div>
                        <div className="mt-2 font-display text-3xl">Apis mellifera, dorsata, florea…</div>
                    </div>
                </Link>
                <Link to="/learn/flora" className="relative group overflow-hidden rounded-md aspect-[4/3]">
                    <img src={FLOWER_IMG} alt="Flower" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                    <div className="absolute bottom-6 left-6 right-6 text-brand-bone">
                        <div className="eyebrow text-brand-amber">Explore the flora</div>
                        <div className="mt-2 font-display text-3xl">Tulasi, Mahua, Karanj and more.</div>
                    </div>
                </Link>
            </section>

            {/* 7 · BEEKEEPING CHALLENGES */}
            <section className="bg-brand-sand/60 py-20">
                <div className="container-hf grid md:grid-cols-12 gap-10 items-center">
                    <div className="md:col-span-5 relative aspect-[4/3] overflow-hidden rounded-md">
                        <img src={APIARY_IMG} alt="Apiary" className="absolute inset-0 h-full w-full object-cover" />
                    </div>
                    <div className="md:col-span-7">
                        <div className="eyebrow">Beekeeping is more than harvesting honey</div>
                        <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark leading-tight">
                            Heat, storms, pests, absconding, dearth — the part you don't see.
                        </h2>
                        <p className="mt-5 prose-hf">
                            Beekeeping means learning by doing. Colony loss, weak colonies, swarming, wax moth, pesticide risks and low honey years are all part of the reality. We would rather document that honestly than pretend the farm runs itself.
                        </p>
                        <Link to="/learn/challenges" className="btn-outline mt-4">Read our challenges</Link>
                    </div>
                </div>
            </section>

            {/* 8 · RESPONSIBLE WILD HONEY */}
            <section className="container-hf py-20 grid md:grid-cols-12 gap-10 items-center">
                <div className="md:col-span-7">
                    <div className="eyebrow">Responsible wild forest honey</div>
                    <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark leading-tight">
                        Sometimes responsible harvesting means walking away.
                    </h2>
                    <p className="mt-5 prose-hf">
                        Honique Farms works with experienced native forest honey foragers. Before harvesting, the colony is inspected — its strength, brood presence and honey stores considered. Honey-bearing portions are targeted; brood-containing portions are avoided where identifiable. The remaining nest structure and colony are left in place. We prefer not to repeatedly harvest the same known wild colony, and wherever possible, no more than once per year.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-3">
                        <Link to="/sustainability" className="btn-primary">Our approach</Link>
                        <Link to="/honey/wild-forest-honey" className="btn-outline">Wild Forest Honey</Link>
                    </div>
                </div>
                <div className="md:col-span-5 relative aspect-[4/5] overflow-hidden rounded-md">
                    <img src={FOREST_IMG} alt="Forest" className="absolute inset-0 h-full w-full object-cover" />
                </div>
            </section>

            {/* 9 · LEARN */}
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

            {/* 10 · TRACE */}
            <section className="container-hf py-20 grid md:grid-cols-12 gap-10 items-center">
                <div className="md:col-span-6">
                    <div className="eyebrow">Trace your jar</div>
                    <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bark leading-tight">Every batch has its own record.</h2>
                    <p className="mt-5 prose-hf">Enter a batch code to see the floral source, general harvest region, harvest period and — where confirmed — the bee species. Approved lab reports appear only after review.</p>
                    <TraceForm />
                </div>
                <div className="md:col-span-6 relative aspect-[4/3] overflow-hidden rounded-md">
                    <img src={BEE_IMG} alt="Bee on a flower" className="absolute inset-0 h-full w-full object-cover" />
                </div>
            </section>

            {/* 11 · OUR VISION */}
            <section className="relative overflow-hidden">
                <div className="absolute inset-0">
                    <img src={FOREST_IMG} alt="Forest" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-brand-bark/70" />
                </div>
                <div className="relative container-hf py-24 text-center">
                    <div className="text-[11px] uppercase tracking-[0.24em] text-brand-amber">Our vision</div>
                    <h2 className="mt-4 font-display text-4xl md:text-5xl text-brand-bone max-w-3xl mx-auto leading-[1.1]">
                        Apiculture today. Responsible farming tomorrow.
                    </h2>
                    <p className="mt-6 text-brand-bone/80 max-w-2xl mx-auto">
                        Honey and apiculture are our starting point. Organic farming, seasonal produce, ghee, dairy, mushrooms, poultry and modern agri-tech are part of our longer arc — pursued responsibly, one step at a time.
                    </p>
                    <div className="mt-8 flex justify-center gap-3 flex-wrap">
                        <Link to="/vision" className="btn-amber">Our Vision</Link>
                        <Link to="/our-story" className="btn-outline !border-brand-bone !text-brand-bone hover:!bg-brand-bone hover:!text-brand-bark">Our Story</Link>
                    </div>
                </div>
            </section>

            {/* MYTHS BAND */}
            {myths.length > 0 && (
                <section className="bg-brand-moss text-brand-bone py-20 relative overflow-hidden">
                    <div className="container-hf">
                        <div className="flex items-end justify-between gap-4">
                            <div>
                                <div className="text-[11px] uppercase tracking-[0.24em] font-semibold text-brand-amber">Myths &amp; Facts</div>
                                <h2 className="mt-3 font-display text-3xl md:text-4xl text-brand-bone">Common misconceptions, gently corrected.</h2>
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
            )}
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
