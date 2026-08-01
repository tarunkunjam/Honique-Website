import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usePageMeta } from "@/hooks/usePageMeta";
import { api } from "@/lib/api";

const FOREST = "https://images.unsplash.com/photo-1777377372424-279010baea36?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";
const APIARY = "https://images.unsplash.com/photo-1783089421912-325977d28a9f?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";
const HIVE_HOME = "https://images.unsplash.com/photo-1573697610008-4c72b4e9508f?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";

function useSettings() {
    const [s, setS] = useState({});
    useEffect(() => { api.get("/settings").then(({ data }) => setS(data || {})).catch(() => {}); }, []);
    return s;
}

export function OurStory() {
    const s = useSettings();
    usePageMeta({
        title: "Our Story",
        description: "How Honique Farms began — from a question about the food we bring home to a farm built around transparency.",
    });
    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-14 md:py-20 max-w-3xl">
                    <div className="eyebrow">Our Story</div>
                    <h1 className="mt-3 font-display text-4xl md:text-6xl leading-tight text-brand-bark">
                        How much do we really know about the food we bring home?
                    </h1>
                    <p className="mt-5 text-brand-bark-2 text-lg">
                        Honique Farms began from that question. Most information we saw was on the label. Very little of the actual beekeeping journey was visible.
                    </p>
                </div>
            </section>
            <section className="container-hf py-14 grid md:grid-cols-2 gap-10 items-center">
                <div className="aspect-[4/3] overflow-hidden rounded-md"><img src={APIARY} alt="Apiary" className="h-full w-full object-cover" /></div>
                <div className="prose-hf">
                    <h2>What we're building</h2>
                    <p>Honique Farms was built around transparency. The goal is not to tell customers a product is natural or responsibly produced — the goal is to show it. Where it came from. How it was produced or collected. The bees. The flora. The harvest. The processing. The challenges. The evidence.</p>
                    <p>The brand idea began in 2024 and was implemented in 2025. The early journey included financial challenges, training, difficulty obtaining colonies, uncertainty and continuous learning. <em>Every day is a new learning.</em></p>
                </div>
            </section>

            <section className="bg-brand-sand/50 py-14">
                <div className="container-hf grid md:grid-cols-12 gap-8 items-center max-w-5xl">
                    <div className="md:col-span-4">
                        <div className="aspect-square rounded-full bg-brand-sand border border-brand-border grid place-items-center overflow-hidden">
                            {/* Founder photo placeholder — replace via Admin when available */}
                            <div className="font-display text-4xl text-brand-moss">STK</div>
                        </div>
                    </div>
                    <div className="md:col-span-8">
                        <div className="eyebrow">Founder</div>
                        <h2 className="mt-2 font-display text-3xl md:text-4xl text-brand-bark">
                            {s.founder_name || "Sai Tharun Kunjam"}
                        </h2>
                        <div className="text-sm text-brand-bark-2 mt-1">{s.founder_title || "Founder, Honique Farms"}</div>
                        <p className="mt-4 prose-hf">
                            Honique Farms is a proprietorship. A photograph of the founder will be added when available.
                        </p>
                    </div>
                </div>
            </section>

            <section className="container-hf py-14 max-w-3xl">
                <div className="eyebrow">The Team</div>
                <h2 className="mt-2 font-display text-3xl text-brand-bark">Small, growing, honest.</h2>
                <p className="mt-3 prose-hf">
                    Our team profiles will be added here as members join and their information is confirmed. We won't invent them.
                </p>
            </section>
        </div>
    );
}

export function Sustainability() {
    usePageMeta({
        title: "Sustainability",
        description: "Colony-first apiculture, responsible wild-honey collection, and a farm that respects natural rhythms.",
    });
    return (
        <div>
            <section className="bg-brand-moss text-brand-bone py-16 md:py-24 relative overflow-hidden">
                <div className="absolute inset-0 opacity-30"><img src={FOREST} alt="" className="h-full w-full object-cover" /></div>
                <div className="relative container-hf max-w-3xl">
                    <div className="text-[11px] uppercase tracking-[0.24em] font-semibold text-brand-amber">Sustainability</div>
                    <h1 className="mt-3 font-display text-4xl md:text-6xl leading-[1.05] text-brand-bone">The colony comes before the harvest.</h1>
                    <p className="mt-6 text-brand-bone/85 max-w-2xl text-lg">
                        Sustainability isn't achieved by owning bee boxes. It comes from how colonies are managed — and, for wild honey, from choosing when not to harvest at all.
                    </p>
                </div>
            </section>

            <section className="container-hf py-14 grid md:grid-cols-2 gap-6">
                {[
                    ["Colony first", "Harvest decisions consider colony condition, brood and food reserves."],
                    ["Protect brood", "Developing bees are not treated as harvestable comb."],
                    ["Preserve reusable comb", "Managed hives return extracted frames so bees can reuse comb."],
                    ["Selective wild harvesting", "We prefer not to repeatedly harvest the same known wild colony — wherever possible, no more than once per year."],
                    ["Sometimes we walk away", "When conditions aren't right, we don't harvest at all."],
                    ["Feeding during dearth", "We provide feeding during nectar/pollen shortage when required."],
                    ["Work with foragers", "For wild honey we work with experienced native forest honey foragers, encouraging responsible collection."],
                    ["Respect the ecosystem", "Bees, flowers, forests and farms are part of the same web."],
                ].map(([t, d], i) => (
                    <div key={t} className="hf-card p-6 bg-white">
                        <div className="font-mono text-xs text-brand-moss">0{i + 1}</div>
                        <div className="mt-2 font-display text-2xl text-brand-bark leading-tight">{t}</div>
                        <p className="mt-2 text-brand-bark-2 text-sm">{d}</p>
                    </div>
                ))}
            </section>

            <section className="container-hf pb-14 grid md:grid-cols-2 gap-6">
                <div className="hf-card p-6 bg-brand-sand">
                    <div className="eyebrow">What we're doing today</div>
                    <ul className="mt-3 list-disc pl-5 text-sm text-brand-bark-2 space-y-1">
                        <li>Managed-hive harvesting with colony-first decisions</li>
                        <li>Selective wild honey collection with native forest honey foragers</li>
                        <li>No intentional heating in extraction or bottling</li>
                        <li>Natural settling before bottling for wild honey</li>
                        <li>Glass bottles; tamper-sealed jars</li>
                    </ul>
                </div>
                <div className="hf-card p-6 bg-white">
                    <div className="eyebrow">Where we're going</div>
                    <ul className="mt-3 list-disc pl-5 text-sm text-brand-bark-2 space-y-1">
                        <li>Progressively eco-friendlier packaging</li>
                        <li>More documented field evidence — media, batch records, lab reports</li>
                        <li>Expanding into organic farming and other farm products</li>
                        <li>Practical technology where it helps the ecosystem, not against it</li>
                    </ul>
                </div>
            </section>

            <section className="container-hf pb-16">
                <div className="hf-card p-6 bg-white flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="eyebrow">Learn more</div>
                        <div className="font-display text-2xl text-brand-bark mt-1">The Field Journal</div>
                    </div>
                    <Link to="/learn/field-journal" className="btn-primary">Read our field entries</Link>
                </div>
            </section>
        </div>
    );
}

export function Vision() {
    usePageMeta({
        title: "Our Vision",
        description: "Apiculture is our starting point. Organic farming, dairy, mushrooms, poultry and modern agri-tech are part of our longer arc — pursued responsibly.",
    });
    return (
        <div>
            <section className="container-hf py-14 md:py-20 max-w-3xl">
                <div className="eyebrow">Our Vision</div>
                <h1 className="mt-3 font-display text-4xl md:text-6xl leading-tight text-brand-bark">
                    Apiculture today. Responsible farming tomorrow.
                </h1>
                <p className="mt-5 text-brand-bark-2 text-lg">
                    Honique Farms' current primary operation is honey and apiculture. Our broader interests are future-facing — pursued one careful step at a time.
                </p>
            </section>
            <section className="container-hf pb-14 grid md:grid-cols-3 gap-6">
                {[
                    ["Organic farming", "Cereals, millets, oils, pulses, rice, seasonal vegetables and fruits — grown responsibly."],
                    ["Dairy & farm foods", "Ghee, milk products, poultry and eggs — where conditions and ethics allow."],
                    ["Mushrooms & specialty crops", "Diversified produce that supports biodiversity."],
                    ["Multi-layer farming", "Different crops in vertical proximity to make efficient use of land."],
                    ["Polyhouses & climate control", "Where controlled conditions genuinely help."],
                    ["Modern agri-tech", "Practical technology, including AI-assisted tools, applied thoughtfully."],
                ].map(([t, d], i) => (
                    <div key={t} className="hf-card p-6 bg-white">
                        <div className="font-mono text-xs text-brand-moss">0{i + 1}</div>
                        <div className="mt-2 font-display text-2xl text-brand-bark leading-tight">{t}</div>
                        <p className="mt-2 text-brand-bark-2 text-sm">{d}</p>
                    </div>
                ))}
            </section>
            <section className="container-hf pb-14">
                <div className="rounded-md border border-brand-amber/60 bg-brand-amber/10 px-5 py-4 text-sm text-brand-bark">
                    <span className="eyebrow text-brand-amber-dark">Future initiative</span>
                    <span className="ml-3">These are future plans, not current products. They will not appear in the Shop until they exist.</span>
                </div>
            </section>
        </div>
    );
}

export function Contact() {
    const s = useSettings();
    usePageMeta({ title: "Contact", description: "Contact Honique Farms about our honey, wholesale enquiries or feedback." });
    const phone = s.contact_phone || "8500001065";
    const email = s.contact_email || "honiquefarms@gmail.com";
    const ig = s.instagram_url || "https://instagram.com/thehonique";
    return (
        <div className="container-hf py-14 max-w-3xl">
            <div className="eyebrow">Contact</div>
            <h1 className="mt-2 font-display text-4xl md:text-5xl text-brand-bark">Say hello.</h1>
            <p className="mt-3 text-brand-bark-2">For questions about our honey, wholesale enquiries or any feedback — we'll respond as soon as we can.</p>

            <div className="mt-8 grid sm:grid-cols-2 gap-4">
                <a data-testid="contact-phone" href={`tel:${phone}`} className="hf-card p-5 bg-white block hover:border-brand-moss transition-colors">
                    <div className="eyebrow">Phone</div><div className="mt-1 font-mono text-brand-bark">{phone}</div>
                </a>
                <a data-testid="contact-whatsapp" href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" className="hf-card p-5 bg-white block hover:border-brand-moss transition-colors">
                    <div className="eyebrow">WhatsApp</div><div className="mt-1 font-mono text-brand-bark">{phone}</div>
                </a>
                <a data-testid="contact-email" href={`mailto:${email}`} className="hf-card p-5 bg-white block hover:border-brand-moss transition-colors">
                    <div className="eyebrow">Email</div><div className="mt-1 text-brand-bark">{email}</div>
                </a>
                <a data-testid="contact-instagram" href={ig} target="_blank" rel="noreferrer" className="hf-card p-5 bg-white block hover:border-brand-moss transition-colors">
                    <div className="eyebrow">Instagram</div><div className="mt-1 text-brand-bark">@{s.instagram_handle || "thehonique"}</div>
                </a>
            </div>

            <div className="mt-6 hf-card p-5 bg-brand-sand/60">
                <div className="eyebrow">Address</div>
                <div className="mt-1 text-brand-bark">
                    {s.address_line1 || "Addateegala"}<br />
                    {s.address_line2 || "East Agency, Polavaram District"}<br />
                    {s.address_state || "Andhra Pradesh"} — {s.address_pincode || "533428"}, {s.address_country || "India"}
                </div>
                <div className="mt-3 eyebrow">Support Hours</div>
                <div className="mt-1 text-brand-bark">{s.customer_service_hours || "9:00 AM – 6:00 PM, Monday – Sunday"}</div>
            </div>

            <form onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                try {
                    await (await import("@/lib/api")).api.post("/contact", { name: fd.get("name"), email: fd.get("email"), message: fd.get("message") });
                    e.currentTarget.reset();
                    const { toast } = await import("sonner");
                    toast.success("Message sent. Thank you.");
                } catch {
                    const { toast } = await import("sonner");
                    toast.error("Could not send. Try again.");
                }
            }} className="mt-10 space-y-4">
                <Input name="name" label="Name" />
                <Input name="email" label="Email" type="email" />
                <label className="block">
                    <span className="eyebrow">Message</span>
                    <textarea data-testid="contact-message" name="message" required rows={5} className="mt-1.5 w-full px-3 py-2 rounded-md border border-brand-border bg-white text-brand-bark focus:outline-none focus:border-brand-moss" />
                </label>
                <button data-testid="contact-submit" className="btn-primary">Send message</button>
            </form>
        </div>
    );
}
function Input({ name, label, type = "text" }) {
    return (
        <label className="block">
            <span className="eyebrow">{label}</span>
            <input data-testid={`contact-${name}`} required type={type} name={name} className="mt-1.5 w-full h-11 px-3 rounded-md border border-brand-border bg-white text-brand-bark focus:outline-none focus:border-brand-moss" />
        </label>
    );
}

export function FAQ() {
    usePageMeta({ title: "FAQ", description: "Answers to common questions about Honique Farms honey — variation, crystallization, batches, wild vs apiary, and traceability." });
    return (
        <div className="container-hf py-14 max-w-3xl">
            <div className="eyebrow">FAQ</div>
            <h1 className="mt-2 font-display text-4xl md:text-5xl text-brand-bark">Frequently asked.</h1>
            <div className="mt-8 space-y-4 prose-hf">
                <h3>Why does my honey look different from last time?</h3>
                <p>Natural honey varies with floral source, weather, season and location. Batch variation is normal.</p>
                <h3>Does honey crystallize?</h3>
                <p>Yes. Crystallization is a natural process influenced by composition and temperature. It is not a defect.</p>
                <h3>Do bees only collect Tulasi nectar for Tulasi Flora Honey?</h3>
                <p>No. Colonies are positioned where Tulasi is a dominant floral resource during flowering. Bees remain free to forage naturally.</p>
                <h3>Is Wild Forest Honey centrifuged?</h3>
                <p>No. Wild comb is pressed. Brood-containing comb is not intentionally collected for pressing.</p>
                <h3>Can I trace my batch?</h3>
                <p>Yes — <Link to="/trace" className="text-brand-moss">enter your batch code</Link> to see the batch page.</p>
                <h3>Where do you ship?</h3>
                <p>Local delivery, Andhra Pradesh, and All-India shipping. Dispatch target within 24 hours.</p>
            </div>
        </div>
    );
}

export function StaticPage({ title, body }) {
    usePageMeta({ title, noindex: true, description: "Draft placeholder policy — content pending." });
    return (
        <div className="container-hf py-14 max-w-3xl">
            <div className="rounded-md border border-brand-amber/60 bg-brand-amber/10 px-4 py-3 text-sm text-brand-bark">
                <span className="eyebrow text-brand-amber-dark">Draft</span>
                <span className="ml-3">This is a placeholder policy. Verified Honique Farms policy will replace this before launch.</span>
            </div>
            <div className="eyebrow mt-8">Policy</div>
            <h1 data-testid="static-title" className="mt-2 font-display text-4xl text-brand-bark">{title}</h1>
            <div className="mt-6 prose-hf whitespace-pre-wrap">{body || "[Placeholder — content to be edited via Admin]"}</div>
        </div>
    );
}

export function NotFound() {
    usePageMeta({ title: "Not found", noindex: true });
    return (
        <div className="container-hf py-24 text-center">
            <div className="eyebrow">404</div>
            <h1 className="mt-3 font-display text-4xl text-brand-bark">This page has flown elsewhere.</h1>
            <Link to="/" className="btn-primary mt-8 inline-flex">Back home</Link>
        </div>
    );
}
