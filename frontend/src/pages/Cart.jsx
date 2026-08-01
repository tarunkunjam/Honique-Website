import { Link } from "react-router-dom";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { money } from "@/lib/api";
import { Minus, Plus, Trash2 } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function Cart() {
    usePageMeta({ title: "Cart", noindex: true });
    const { items, setQty, remove, priced, pricing, couponCode, setCouponCode, priceCart } = useCart();
    const [coupon, setCoupon] = useState(couponCode || "");

    if (items.length === 0) {
        return (
            <div className="container-hf py-24 text-center">
                <div className="eyebrow">Your Cart</div>
                <h1 className="mt-3 font-display text-4xl text-brand-bark">Empty — for now.</h1>
                <p className="mt-3 text-brand-bark-2">A jar of honey is one click away.</p>
                <Link to="/shop" data-testid="cart-empty-cta" className="btn-primary mt-8 inline-flex">Browse Honey</Link>
            </div>
        );
    }

    return (
        <div className="container-hf py-12 grid md:grid-cols-12 gap-10">
            <div className="md:col-span-8">
                <div className="eyebrow">Cart</div>
                <h1 className="mt-2 font-display text-3xl md:text-4xl text-brand-bark">Your selections</h1>
                <ul className="mt-8 divide-y divide-brand-border" data-testid="cart-list">
                    {items.map((i) => (
                        <li key={`${i.product_id}::${i.variant_id}`} className="py-5 grid grid-cols-12 gap-4 items-center">
                            <div className="col-span-3 sm:col-span-2">
                                <div className="aspect-square bg-brand-sand rounded-sm overflow-hidden">
                                    {i.image && <img src={i.image} alt={i.product_name} className="h-full w-full object-cover" />}
                                </div>
                            </div>
                            <div className="col-span-9 sm:col-span-6">
                                <Link to={`/honey/${i.product_slug}`} className="font-display text-lg text-brand-bark hover:text-brand-moss">{i.product_name}</Link>
                                <div className="text-xs text-brand-bark-2 mt-1">{i.variant_label}</div>
                                <button data-testid={`cart-remove-${i.product_id}`} onClick={() => remove(i.product_id, i.variant_id)} className="mt-2 text-xs text-brand-bark-2 hover:text-red-700 inline-flex items-center gap-1">
                                    <Trash2 className="h-3 w-3" /> Remove
                                </button>
                            </div>
                            <div className="col-span-6 sm:col-span-2">
                                <div className="inline-flex items-center border border-brand-border rounded-md">
                                    <button data-testid={`cart-dec-${i.product_id}`} className="w-9 h-9 hover:bg-brand-sand" onClick={() => setQty(i.product_id, i.variant_id, i.quantity - 1)}><Minus className="h-3 w-3 mx-auto" /></button>
                                    <div className="w-10 text-center font-mono text-sm">{i.quantity}</div>
                                    <button data-testid={`cart-inc-${i.product_id}`} className="w-9 h-9 hover:bg-brand-sand" onClick={() => setQty(i.product_id, i.variant_id, i.quantity + 1)}><Plus className="h-3 w-3 mx-auto" /></button>
                                </div>
                            </div>
                            <div className="col-span-6 sm:col-span-2 text-right font-mono text-sm">{money(i.unit_price * i.quantity)}</div>
                        </li>
                    ))}
                </ul>
            </div>
            <aside className="md:col-span-4">
                <div className="hf-card p-6 md:sticky md:top-28">
                    <div className="eyebrow">Order Summary</div>
                    <dl className="mt-5 space-y-3 text-sm">
                        <Row l="Subtotal" v={pricing ? "…" : money(priced?.subtotal || 0)} />
                        <Row l="Discount" v={priced?.discount ? `− ${money(priced.discount)}` : money(0)} />
                        <Row l={priced?.shipping_fee === 0 && (priced?.subtotal || 0) >= 999 ? "Shipping (free over ₹999)" : "Shipping"} v={money(priced?.shipping_fee || 0)} />
                        <div className="hairline pt-3 flex justify-between items-baseline">
                            <dt className="text-brand-bark">Total</dt>
                            <dd data-testid="cart-total" className="font-mono text-2xl text-brand-bark">{money(priced?.total || 0)}</dd>
                        </div>
                    </dl>
                    <div className="mt-6">
                        <label className="eyebrow" htmlFor="coupon">Coupon</label>
                        <div className="mt-2 flex gap-2">
                            <input id="coupon" data-testid="coupon-input" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Code" className="flex-1 h-10 px-3 rounded-md border border-brand-border bg-white text-sm" />
                            <button data-testid="coupon-apply" onClick={() => { setCouponCode(coupon); }} className="btn-outline !py-2">Apply</button>
                        </div>
                    </div>
                    <Link to="/checkout" data-testid="cart-checkout-btn" className="btn-primary w-full mt-6 justify-center">Proceed to Checkout</Link>
                    <Link to="/shop" className="btn-ghost w-full mt-2 justify-center">Continue shopping</Link>
                </div>
            </aside>
        </div>
    );
}

function Row({ l, v }) {
    return (
        <div className="flex items-center justify-between">
            <dt className="text-brand-bark-2">{l}</dt>
            <dd className="font-mono text-brand-bark">{v}</dd>
        </div>
    );
}
