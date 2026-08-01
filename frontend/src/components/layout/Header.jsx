import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Menu, X, Search as SearchIcon, ShoppingBag, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";

const NAV = [
    { label: "Shop", to: "/shop" },
    { label: "Our Honey", to: "/learn/honey" },
    { label: "Learn", to: "/learn" },
    { label: "Sustainability", to: "/sustainability" },
    { label: "Trace", to: "/trace" },
    { label: "Our Story", to: "/our-story" },
];

export default function Header() {
    const { user } = useAuth();
    const { count } = useCart();
    const nav = useNavigate();
    const [q, setQ] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);

    const submitSearch = (e) => {
        e.preventDefault();
        if (!q.trim()) return;
        nav(`/search?q=${encodeURIComponent(q.trim())}`);
        setSearchOpen(false);
    };

    return (
        <header className="sticky top-0 z-40 bg-[color:var(--brand-bone)]/95 backdrop-blur border-b border-[color:var(--brand-border)]">
            <div className="container-hf flex items-center justify-between h-16 md:h-20">
                {/* Mobile menu */}
                <div className="md:hidden">
                    <Sheet>
                        <SheetTrigger asChild>
                            <button aria-label="Open menu" data-testid="menu-open-btn" className="p-2 -ml-2 text-brand-bark">
                                <Menu className="h-6 w-6" />
                            </button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-[85vw] max-w-sm bg-brand-bone">
                            <div className="flex flex-col gap-1 mt-8">
                                {NAV.map((n) => (
                                    <NavLink
                                        key={n.to}
                                        to={n.to}
                                        data-testid={`m-nav-${n.label.toLowerCase().replace(/\s+/g, '-')}`}
                                        className={({ isActive }) =>
                                            `px-4 py-3 rounded-md text-base ${isActive ? "bg-brand-sand text-brand-moss" : "text-brand-bark hover:bg-brand-sand"}`
                                        }
                                    >{n.label}</NavLink>
                                ))}
                                <div className="hairline my-3" />
                                <NavLink to="/track-order" data-testid="m-nav-track" className="px-4 py-3 rounded-md text-base text-brand-bark hover:bg-brand-sand">Track Order</NavLink>
                                <NavLink to="/contact" data-testid="m-nav-contact" className="px-4 py-3 rounded-md text-base text-brand-bark hover:bg-brand-sand">Contact</NavLink>
                                <NavLink to={user ? "/account" : "/login"} data-testid="m-nav-account" className="px-4 py-3 rounded-md text-base text-brand-bark hover:bg-brand-sand">
                                    {user ? "My Account" : "Sign In"}
                                </NavLink>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>

                {/* Logo */}
                <Link to="/" data-testid="header-logo" className="flex items-baseline gap-2">
                    <span className="font-display text-2xl md:text-3xl tracking-tight text-brand-bark">Honique</span>
                    <span className="hidden sm:inline text-[10px] uppercase tracking-[0.28em] text-brand-moss">Farms</span>
                </Link>

                {/* Desktop nav */}
                <nav className="hidden md:flex items-center gap-7">
                    {NAV.map((n) => (
                        <NavLink
                            key={n.to}
                            to={n.to}
                            data-testid={`nav-${n.label.toLowerCase().replace(/\s+/g, '-')}`}
                            className={({ isActive }) =>
                                `text-[13px] tracking-wide ${isActive ? "text-brand-moss" : "text-brand-bark hover:text-brand-moss"} transition-colors`
                            }
                        >{n.label}</NavLink>
                    ))}
                </nav>

                {/* Right */}
                <div className="flex items-center gap-1 md:gap-2">
                    <Sheet open={searchOpen} onOpenChange={setSearchOpen}>
                        <SheetTrigger asChild>
                            <button aria-label="Search" data-testid="search-open-btn" className="p-2 rounded-md text-brand-bark hover:bg-brand-sand">
                                <SearchIcon className="h-5 w-5" />
                            </button>
                        </SheetTrigger>
                        <SheetContent side="top" className="bg-brand-bone">
                            <form onSubmit={submitSearch} className="container-hf py-6">
                                <label className="eyebrow">Search</label>
                                <div className="mt-3 flex gap-2">
                                    <Input
                                        autoFocus
                                        data-testid="search-input"
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder="Try 'tulasi', 'crystallization', 'apis cerana'..."
                                        className="h-12 text-base bg-white border-brand-border"
                                    />
                                    <button data-testid="search-submit-btn" type="submit" className="btn-primary">Search</button>
                                </div>
                            </form>
                        </SheetContent>
                    </Sheet>
                    <Link to={user ? "/account" : "/login"} data-testid="header-account" aria-label="Account" className="hidden sm:inline-flex p-2 rounded-md text-brand-bark hover:bg-brand-sand">
                        <User className="h-5 w-5" />
                    </Link>
                    <Link to="/cart" data-testid="header-cart" aria-label="Cart" className="relative p-2 rounded-md text-brand-bark hover:bg-brand-sand">
                        <ShoppingBag className="h-5 w-5" />
                        {count > 0 && (
                            <span data-testid="cart-count" className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-amber text-white text-[10px] flex items-center justify-center">
                                {count}
                            </span>
                        )}
                    </Link>
                </div>
            </div>
        </header>
    );
}
