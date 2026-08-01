import { Link } from "react-router-dom";
import { usePageMeta } from "@/hooks/usePageMeta";

const FOREST = "https://images.unsplash.com/photo-1777377372424-279010baea36?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";
const APIARY = "https://images.unsplash.com/photo-1783089421912-325977d28a9f?crop=entropy&cs=srgb&fm=jpg&w=1400&q=85";

export function OurStory() {
    usePageMeta({
        title: "Our Story",
        description: "Honique Farms — a patient practice grounded in apiculture, organic farming and sustainability.",
    });
    return (
        <div>
            <section className="border-b border-brand-border">
                <div className="container-hf py-14 md:py-20 max-w-3xl">
                    <div className="eyebrow">Our Story</div>
                    <h1 className="mt-3 font-display text-4xl md:text-6xl leading-tight text-brand-bark">A patient honey. A patient practice.</h1>
                    <p className="mt-5 text-brand-bark-2 text-lg">Honique Farms began with a simple idea: honey should be understood, not just consumed. From the flower to the hive, from the hive to your jar — this is our attempt at doing it responsibly.</p>
                </div>
            </section>
            <section className="container-hf py-14 grid md:grid-cols-2 gap-10 items-center">
                <div className="aspect-[4/3] overflow-hidden rounded-md"><img src={APIARY} alt="Apiary" className="h-full w-full object-cover" /></div>
                <div className="prose-hf">
                    <h2>What we believe</h2>
                    <p>Bees make honey. Beekeepers manage colonies. The best honey doesn't come from the fastest harvest — it comes from patient work with the seasons and the bees.</p>
                    <p>All product-specific claims on this website will always be evidence-based. Where we don't know something yet, we'll say so.</p>
                </div>
            </section>
        </div>
    );
}

export function Sustainability() {
    usePageMeta({
        title: "Sustainability",
        description: "Colony-first beekeeping and responsible harvesting — how Honique Farms approaches sustainability.",
    });
    return (
        <div>
            <section className="bg-brand-moss text-brand-bone py-16 md:py-24 relative overflow-hidden">
                <div className="absolute inset-0 opacity-30"><img src={FOREST} alt="" className="h-full w-full object-cover" /></div>
                <div className="relative container-hf max-w-3xl">
                    <div className="text-[11px] uppercase tracking-[0.24em] font-semibold text-brand-amber">Sustainability</div>
                    <h1 className="mt-3 font-display text-4xl md:text-6xl leading-[1.05] text-brand-bone">Harvest Honey. Preserve the Colony.</h1>
                    <p className="mt-6 text-brand-bone/85 max-w-2xl text-lg">Sustainability isn't achieved by owning bee boxes. It comes from how colonies are managed.</p>
                </div>
            </section>
            <section className="container-hf py-14 grid md:grid-cols-2 gap-6">
                {[
                    ["Colony first", "Harvest decisions consider colony condition and food requirements."],
                    ["Protect brood", "Developing bees are not treated as harvestable comb."],
                    ["Preserve comb where appropriate", "Reusable comb represents significant colony effort."],
                    ["Respect seasonal limits", "Not every nectar flow must become a harvest."],
                    ["Monitor colony health", "Long-term colony health matters more than maximizing short-term yield."],
                    ["Work with floral cycles", "Honey production follows ecological and seasonal conditions."],
                    ["Responsible pollination", "Recognize honeybees as part of broader ecosystems."],
                    ["Responsible wild harvesting", "Where wild honey is harvested, emphasize limited and responsible practices."],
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
                    <div className="eyebrow">Destructive harvesting</div>
                    <ul className="mt-3 list-disc pl-5 text-sm text-brand-bark-2 space-y-1">
                        <li>Large portions of comb may be removed</li>
                        <li>Brood may be damaged</li>
                        <li>Comb may be crushed</li>
                        <li>Colony may experience severe disturbance</li>
                        <li>Bees may need to rebuild comb</li>
                    </ul>
                </div>
                <div className="hf-card p-6 bg-white">
                    <div className="eyebrow">Responsible managed harvesting</div>
                    <ul className="mt-3 list-disc pl-5 text-sm text-brand-bark-2 space-y-1">
                        <li>Suitable mature honey stores are selected</li>
                        <li>Brood areas are protected</li>
                        <li>Reusable frames/comb can often be preserved</li>
                        <li>Colony condition can be inspected</li>
                        <li>Food reserves considered before harvest</li>
                    </ul>
                </div>
            </section>
            <section className="container-hf pb-16">
                <div className="hf-card p-6 bg-white flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="eyebrow">Related</div>
                        <div className="font-display text-2xl text-brand-bark mt-1">Read our field journal</div>
                    </div>
                    <Link to="/learn/field-journal" className="btn-primary">Field Journal</Link>
                </div>
            </section>
        </div>
    );
}

export function Contact() {
    usePageMeta({ title: "Contact", description: "Contact Honique Farms about our honey, wholesale, or our work." });
    return (
        <div className="container-hf py-14 max-w-3xl">
            <div className="eyebrow">Contact</div>
            <h1 className="mt-2 font-display text-4xl md:text-5xl text-brand-bark">Say hello.</h1>
            <p className="mt-3 text-brand-bark-2">For questions about our honey, wholesale, or our work — we'll respond as soon as we can.</p>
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
            }} className="mt-8 space-y-4">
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
    usePageMeta({ title: "FAQ", description: "Answers to common questions about Honique Farms honey, crystallization, batches and traceability." });
    return (
        <div className="container-hf py-14 max-w-3xl">
            <div className="eyebrow">FAQ</div>
            <h1 className="mt-2 font-display text-4xl md:text-5xl text-brand-bark">Frequently asked.</h1>
            <div className="mt-8 space-y-4 prose-hf">
                <h3>Why does my honey look different from last time?</h3>
                <p>Natural honey varies with floral source, weather, season and location. Batch variation is normal.</p>
                <h3>Does honey crystallize?</h3>
                <p>Yes, crystallization is a natural process influenced by composition and temperature. Not a defect.</p>
                <h3>What is floral-source honey?</h3>
                <p>When one flowering source predominates during a nectar flow, its character can show up in the harvest. Bees are not restricted to a single plant.</p>
                <h3>Can I trace my batch?</h3>
                <p>Yes — <Link to="/trace" className="text-brand-moss">enter your batch code</Link> to see the batch page.</p>
            </div>
        </div>
    );
}

/**
 * Placeholder legal pages. Kept noindex until real policies are supplied.
 * The DRAFT banner makes it obvious to reviewers that these are unfinished.
 */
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
