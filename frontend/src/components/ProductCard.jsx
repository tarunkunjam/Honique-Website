import { Link } from "react-router-dom";
import { money } from "@/lib/api";

export default function ProductCard({ p }) {
    const img = p.images?.[0]?.url;
    const activeVariants = (p.variants || []).filter(v => v.is_active !== false);
    const from = activeVariants.length ? Math.min(...activeVariants.map(v => v.price)) : null;
    const comingSoon = p.availability === "coming_soon" || p.is_purchasable === false;
    return (
        <Link
            to={`/honey/${p.slug}`}
            data-testid={`product-card-${p.slug}`}
            className="group block hf-card overflow-hidden transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_-15px_rgba(44,42,41,0.25)]"
        >
            <div className="relative aspect-[4/5] overflow-hidden bg-brand-sand">
                {img ? (
                    <img
                        src={img}
                        alt={p.images?.[0]?.alt || p.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className="h-full w-full bg-brand-sand" />
                )}
                {p.honey_type && !comingSoon && (
                    <span className="absolute top-3 left-3 bg-brand-bone/90 backdrop-blur text-[10px] uppercase tracking-[0.2em] px-2 py-1 rounded-sm text-brand-moss border border-brand-border">
                        {p.honey_type}
                    </span>
                )}
                {comingSoon && (
                    <span data-testid={`coming-soon-${p.slug}`} className="absolute top-3 left-3 bg-brand-amber text-brand-bone text-[10px] uppercase tracking-[0.2em] px-2 py-1 rounded-sm font-semibold">
                        Coming soon
                    </span>
                )}
            </div>
            <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h3 className="font-display text-xl text-brand-bark leading-tight">{p.name}</h3>
                        {p.short_description && (
                            <p className="mt-1 text-sm text-brand-bark-2 line-clamp-2">{p.short_description}</p>
                        )}
                    </div>
                    {!comingSoon && from != null && (
                        <div className="text-right shrink-0">
                            <div className="text-[10px] uppercase tracking-[0.2em] text-brand-bark-2">From</div>
                            <div className="font-mono text-brand-bark">{money(from)}</div>
                        </div>
                    )}
                </div>
            </div>
        </Link>
    );
}
