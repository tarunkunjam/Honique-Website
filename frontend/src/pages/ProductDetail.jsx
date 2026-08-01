import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api, money, formatApiError } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ShieldCheck, Leaf, Truck } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function ProductDetail() {
    const { slug } = useParams();
    const nav = useNavigate();
    const [p, setP] = useState(null);
    const [variant, setVariant] = useState(null);
    const [qty, setQty] = useState(1);
    const [imgIdx, setImgIdx] = useState(0);
    const { addItem } = useCart();
    usePageMeta({ title: p?.name });

    useEffect(() => {
        setP(null);
        api.get(`/products/${slug}`)
            .then(({ data }) => {
                setP(data);
                const active = (data.variants || []).find(v => v.is_active !== false);
                setVariant(active || null);
            })
            .catch(() => setP(false));
    }, [slug]);

    if (p === false) return <NotFound />;
    if (!p) return <div className="container-hf py-24"><div className="animate-pulse text-brand-bark-2">Loading…</div></div>;

    const img = p.images?.[imgIdx]?.url || p.images?.[0]?.url;
    const stock = variant?.stock ?? 0;
    const inStock = stock > 0;

    const addToCart = () => {
        if (!variant) return;
        addItem(p, variant, qty);
        toast.success(`${p.name} added to cart`);
    };
    const buyNow = () => {
        if (!variant) return;
        addItem(p, variant, qty);
        nav("/checkout");
    };

    return (
        <div className="container-hf py-8 md:py-14">
            <nav className="text-xs text-brand-bark-2 mb-6">
                <Link to="/shop" className="hover:text-brand-moss">Shop</Link> <span className="mx-2">/</span>
                <span className="text-brand-bark">{p.name}</span>
            </nav>
            <div className="grid md:grid-cols-12 gap-10">
                <div className="md:col-span-6">
                    <div className="relative aspect-square bg-brand-sand rounded-md overflow-hidden">
                        {img && <img src={img} alt={p.images?.[imgIdx]?.alt || p.name} className="h-full w-full object-cover" />}
                    </div>
                    {p.images?.length > 1 && (
                        <div className="mt-3 flex gap-3">
                            {p.images.map((im, i) => (
                                <button key={i} onClick={() => setImgIdx(i)} className={`h-16 w-16 rounded-sm overflow-hidden border ${i === imgIdx ? "border-brand-moss" : "border-brand-border"}`}>
                                    <img src={im.url} alt={im.alt || ""} className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <div className="md:col-span-6">
                    <div className="eyebrow">{p.honey_type ? `${p.honey_type} honey` : "Honey"}</div>
                    <h1 data-testid="product-title" className="mt-2 font-display text-4xl md:text-5xl leading-[1.05] text-brand-bark">{p.name}</h1>
                    {p.short_description && <p className="mt-4 text-brand-bark-2 leading-relaxed">{p.short_description}</p>}

                    <div className="mt-8 hairline pt-6">
                        <div className="eyebrow mb-3">Select weight</div>
                        <div className="flex flex-wrap gap-2" data-testid="variant-picker">
                            {(p.variants || []).filter(v => v.is_active !== false).map((v) => (
                                <button
                                    key={v.id}
                                    data-testid={`variant-${v.sku}`}
                                    onClick={() => setVariant(v)}
                                    className={`px-4 py-2.5 rounded-md border text-sm ${
                                        variant?.id === v.id
                                            ? "bg-brand-bark text-brand-bone border-brand-bark"
                                            : "bg-white text-brand-bark border-brand-border hover:border-brand-bark"
                                    }`}
                                >
                                    {v.label} · <span className="font-mono">{money(v.price)}</span>
                                </button>
                            ))}
                        </div>
                        <div className="mt-6 flex items-baseline gap-3">
                            <div className="font-mono text-3xl text-brand-bark" data-testid="product-price">{variant ? money(variant.price) : "—"}</div>
                            {variant?.mrp && variant.mrp > variant.price && (
                                <div className="text-sm text-brand-bark-2 line-through">{money(variant.mrp)}</div>
                            )}
                        </div>
                        <div className="mt-2 text-sm">
                            {variant && (inStock ? (
                                <span className="text-brand-moss">In stock ({stock} available)</span>
                            ) : (
                                <span className="text-red-700">Out of stock</span>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center border border-brand-border rounded-md overflow-hidden">
                            <button data-testid="qty-dec" onClick={() => setQty(q => Math.max(1, q - 1))} className="w-10 h-11 text-brand-bark hover:bg-brand-sand">−</button>
                            <div data-testid="qty-value" className="w-12 text-center font-mono">{qty}</div>
                            <button data-testid="qty-inc" onClick={() => setQty(q => Math.min(stock || 99, q + 1))} className="w-10 h-11 text-brand-bark hover:bg-brand-sand">+</button>
                        </div>
                        <button data-testid="add-to-cart-btn" disabled={!inStock} onClick={addToCart} className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed">Add to Cart</button>
                        <button data-testid="buy-now-btn" disabled={!inStock} onClick={buyNow} className="btn-amber disabled:opacity-50 disabled:cursor-not-allowed">Buy Now</button>
                    </div>

                    <ul className="mt-8 space-y-2 text-sm text-brand-bark-2">
                        <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-moss" /> Secure checkout — payments verified server-side</li>
                        <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-moss" /> Free shipping in India on orders over ₹999</li>
                        <li className="flex items-center gap-2"><Leaf className="h-4 w-4 text-brand-moss" /> Responsible harvesting philosophy</li>
                    </ul>
                </div>
            </div>

            {/* TABS */}
            <div className="mt-16">
                <Tabs defaultValue="about">
                    <TabsList className="flex-wrap justify-start bg-transparent border-b border-brand-border p-0 h-auto rounded-none w-full">
                        {[
                            ["about", "About"],
                            ["profile", "Taste & Profile"],
                            ["origin", "Origin & Bees"],
                            ["storage", "Storage & Nutrition"],
                            ["faq", "FAQs"],
                        ].map(([k, l]) => (
                            <TabsTrigger key={k} value={k} data-testid={`tab-${k}`} className="rounded-none border-b-2 border-transparent data-[state=active]:border-brand-moss data-[state=active]:text-brand-moss data-[state=active]:bg-transparent px-4 py-3 text-sm">{l}</TabsTrigger>
                        ))}
                    </TabsList>
                    <TabsContent value="about" className="pt-6 max-w-3xl">
                        <div className="prose-hf">
                            <p>{p.description || "[DEMO] Detailed description to be added via Admin."}</p>
                            {p.crystallization_note && (<><h3>Crystallization</h3><p>{p.crystallization_note}</p></>)}
                        </div>
                    </TabsContent>
                    <TabsContent value="profile" className="pt-6 max-w-3xl">
                        <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                            {[
                                ["Colour", p.colour], ["Aroma", p.aroma],
                                ["Taste profile", p.taste_profile], ["Texture", p.texture],
                            ].map(([l, v]) => (
                                <div key={l}>
                                    <dt className="eyebrow">{l}</dt>
                                    <dd className="mt-1 text-brand-bark-2 text-sm">{v || "[Placeholder]"}</dd>
                                </div>
                            ))}
                        </dl>
                    </TabsContent>
                    <TabsContent value="origin" className="pt-6 max-w-3xl">
                        <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
                            <div><dt className="eyebrow">Primary floral source</dt><dd className="mt-1 text-sm text-brand-bark-2">{p.primary_floral_source_slug || "[Placeholder]"}</dd></div>
                            <div><dt className="eyebrow">Origin region</dt><dd className="mt-1 text-sm text-brand-bark-2">{p.origin_region || "[Placeholder]"}</dd></div>
                            <div><dt className="eyebrow">Harvest period</dt><dd className="mt-1 text-sm text-brand-bark-2">{p.harvest_period || "[Placeholder]"}</dd></div>
                            <div><dt className="eyebrow">Bee species</dt><dd className="mt-1 text-sm text-brand-bark-2">{(p.bee_species_slugs || []).join(", ") || "[Placeholder]"}</dd></div>
                            <div><dt className="eyebrow">Harvesting method</dt><dd className="mt-1 text-sm text-brand-bark-2">{p.harvesting_method || "[Placeholder]"}</dd></div>
                            <div><dt className="eyebrow">Extraction & filtration</dt><dd className="mt-1 text-sm text-brand-bark-2">{p.extraction_method || p.filtration_note || "[Placeholder]"}</dd></div>
                        </dl>
                    </TabsContent>
                    <TabsContent value="storage" className="pt-6 max-w-3xl">
                        <div className="prose-hf">
                            <h3>Storage</h3>
                            <p>{p.storage_instructions || "Store in a cool, dry place. Avoid direct sunlight."}</p>
                            <h3>Nutrition</h3>
                            <p>{p.nutrition_info || "[Placeholder — nutrition information to be added via Admin]"}</p>
                            <h3>Lab / testing</h3>
                            <p>{p.lab_info || "[Placeholder]"}</p>
                        </div>
                    </TabsContent>
                    <TabsContent value="faq" className="pt-6 max-w-3xl">
                        <Accordion type="single" collapsible>
                            {(p.faqs && p.faqs.length ? p.faqs : [
                                { q: "Why does this honey vary between batches?", a: "Natural honey varies with floral source, weather, season and location. Batch variation is normal." },
                                { q: "Does this honey crystallize?", a: "Yes — crystallization is natural and depends on composition and temperature. Not a defect." },
                            ]).map((f, i) => (
                                <AccordionItem key={i} value={`q${i}`}>
                                    <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                                    <AccordionContent className="text-brand-bark-2">{f.a}</AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}

function NotFound() {
    return (
        <div className="container-hf py-24 text-center">
            <div className="font-display text-3xl text-brand-bark">Product not found</div>
            <Link to="/shop" className="btn-outline mt-6 inline-flex">Back to Shop</Link>
        </div>
    );
}
