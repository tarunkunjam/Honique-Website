import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Instagram, Phone, MessageCircle, Mail, MapPin, Clock } from "lucide-react";

export default function Footer() {
    const [s, setS] = useState({});
    useEffect(() => {
        api.get("/settings").then(({ data }) => setS(data || {})).catch(() => {});
    }, []);
    const phone = s.contact_phone || "8500001065";
    const email = s.contact_email || "honiquefarms@gmail.com";
    const ig = s.instagram_url || "https://instagram.com/thehonique";
    const handle = s.instagram_handle || "thehonique";
    const address1 = s.address_line1 || "Addateegala";
    const address2 = s.address_line2 || "East Agency, Polavaram District";
    const state = s.address_state || "Andhra Pradesh";
    const pincode = s.address_pincode || "533428";
    const hours = s.customer_service_hours || "9 AM – 6 PM, Mon – Sun";

    return (
        <footer className="mt-24 border-t border-[color:var(--brand-border)] bg-brand-sand/40">
            <div className="container-hf py-14 grid grid-cols-2 md:grid-cols-6 gap-8">
                <div className="col-span-2 md:col-span-2">
                    <div className="font-display text-3xl text-brand-bark">Honique Farms</div>
                    <p className="mt-3 text-sm text-brand-bark-2 max-w-md leading-relaxed">
                        {s.brand_tagline || "From Nature, With Care."}<br />
                        <span className="text-brand-moss font-medium">Shop • Learn • Trace.</span>
                    </p>
                    <p className="mt-3 text-xs text-brand-bark-2/80 uppercase tracking-[0.24em]">
                        {s.brand_pillars || "Apiculture • Organic Farming • Sustainability"}
                    </p>

                    <ul className="mt-6 space-y-2 text-sm text-brand-bark">
                        <li className="flex items-start gap-2"><Phone className="h-4 w-4 mt-0.5 text-brand-moss" /><a href={`tel:${phone}`} data-testid="footer-phone" className="hover:text-brand-moss">{phone}</a></li>
                        <li className="flex items-start gap-2"><MessageCircle className="h-4 w-4 mt-0.5 text-brand-moss" /><a href={`https://wa.me/91${phone}`} data-testid="footer-whatsapp" target="_blank" rel="noreferrer" className="hover:text-brand-moss">WhatsApp {phone}</a></li>
                        <li className="flex items-start gap-2"><Mail className="h-4 w-4 mt-0.5 text-brand-moss" /><a href={`mailto:${email}`} data-testid="footer-email" className="hover:text-brand-moss">{email}</a></li>
                        <li className="flex items-start gap-2"><Instagram className="h-4 w-4 mt-0.5 text-brand-moss" /><a href={ig} data-testid="footer-instagram" target="_blank" rel="noreferrer" className="hover:text-brand-moss">@{handle}</a></li>
                        <li className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-0.5 text-brand-moss" /><span>{address1}, {address2}, {state} — {pincode}</span></li>
                        <li className="flex items-start gap-2"><Clock className="h-4 w-4 mt-0.5 text-brand-moss" /><span>{hours}</span></li>
                    </ul>
                </div>
                <FooterCol title="Shop" links={[
                    ["Honey", "/shop"],
                    ["Wild Forest Honey", "/honey/wild-forest-honey"],
                    ["Tulasi Flora Honey", "/honey/tulasi-flora-honey"],
                    ["Multiflora Honey", "/honey/multiflora-honey"],
                    ["Trace Your Honey", "/trace"],
                ]} />
                <FooterCol title="Learn" links={[
                    ["Learn Hub", "/learn"],
                    ["Honey", "/learn/honey"],
                    ["Bees", "/learn/bees"],
                    ["Apiculture", "/learn/apiculture"],
                    ["Challenges", "/learn/challenges"],
                    ["Sustainability", "/learn/sustainability"],
                    ["Myths & Facts", "/learn/myths"],
                    ["Field Journal", "/learn/field-journal"],
                ]} />
                <FooterCol title="Company" links={[
                    ["Our Story", "/our-story"],
                    ["Sustainability", "/sustainability"],
                    ["Our Vision", "/vision"],
                    ["Contact", "/contact"],
                    ["FAQ", "/faq"],
                    ["Track Order", "/track-order"],
                ]} />
            </div>
            <div className="hairline" />
            <div className="container-hf py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-brand-bark-2">
                <div>© {new Date().getFullYear()} Honique Farms · {s.business_type || "Proprietorship"} · All rights reserved.</div>
                <div className="flex flex-wrap items-center gap-5">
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
