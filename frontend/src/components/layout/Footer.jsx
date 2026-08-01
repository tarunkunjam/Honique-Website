import { Link } from "react-router-dom";

export default function Footer() {
    return (
        <footer className="mt-24 border-t border-[color:var(--brand-border)] bg-brand-sand/40">
            <div className="container-hf py-14 grid grid-cols-2 md:grid-cols-5 gap-8">
                <div className="col-span-2">
                    <div className="font-display text-3xl text-brand-bark">Honique Farms</div>
                    <p className="mt-3 text-sm text-brand-bark-2 max-w-md leading-relaxed">
                        Honey shaped by flowers, forests and bees. A three-part experience:
                        <span className="text-brand-moss font-medium"> Shop • Learn • Trace.</span>
                    </p>
                    <p className="mt-3 text-xs text-brand-bark-2/80 uppercase tracking-[0.24em]">Apiculture • Organic Farming • Sustainability</p>
                </div>
                <FooterCol title="Shop" links={[
                    ["Honey", "/shop"],
                    ["Wild Forest Honey", "/honey/wild-forest-honey"],
                    ["Tulasi Honey", "/honey/tulasi-honey"],
                    ["Multifloral Honey", "/honey/multifloral-honey"],
                ]} />
                <FooterCol title="Learn" links={[
                    ["Learn Hub", "/learn"],
                    ["Our Honey", "/learn/honey"],
                    ["Bees", "/learn/bees"],
                    ["Apiculture", "/learn/apiculture"],
                    ["Myths & Facts", "/learn/myths"],
                ]} />
                <FooterCol title="Company" links={[
                    ["Our Story", "/our-story"],
                    ["Sustainability", "/sustainability"],
                    ["Trace Your Honey", "/trace"],
                    ["Track Order", "/track-order"],
                    ["Contact", "/contact"],
                    ["FAQ", "/faq"],
                ]} />
            </div>
            <div className="hairline" />
            <div className="container-hf py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-brand-bark-2">
                <div>© {new Date().getFullYear()} Honique Farms. All rights reserved.</div>
                <div className="flex items-center gap-5">
                    <Link to="/privacy" className="link-under">Privacy</Link>
                    <Link to="/terms" className="link-under">Terms</Link>
                    <Link to="/shipping-policy" className="link-under">Shipping</Link>
                    <Link to="/returns" className="link-under">Returns</Link>
                </div>
            </div>
        </footer>
    );
}

function FooterCol({ title, links }) {
    return (
        <div>
            <div className="eyebrow">{title}</div>
            <ul className="mt-4 space-y-2">
                {links.map(([label, to]) => (
                    <li key={to}>
                        <Link to={to} className="text-sm text-brand-bark hover:text-brand-moss transition-colors">{label}</Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
