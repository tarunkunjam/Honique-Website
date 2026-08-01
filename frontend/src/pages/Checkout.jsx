import { useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api, formatApiError, money } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

// One idempotency key per Checkout page load. Retries of the same submit share it,
// so backend never creates a duplicate order for the same click/refresh cycle.
function makeIdempotencyKey() {
    return "ck_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function Checkout() {
    usePageMeta({ title: "Checkout", noindex: true });
    const nav = useNavigate();
    const { items, priced, clear, couponCode } = useCart();
    const [form, setForm] = useState({
        full_name: "", phone: "", email: "",
        line1: "", line2: "", city: "", state: "", postal_code: "", country: "India",
    });
    const [placing, setPlacing] = useState(false);
    const [err, setErr] = useState(null);
    const idempotencyKey = useMemo(makeIdempotencyKey, []);

    if (items.length === 0) {
        return (
            <div className="container-hf py-24 text-center">
                <div className="font-display text-3xl text-brand-bark">Your cart is empty</div>
                <Link to="/shop" className="btn-primary mt-6 inline-flex">Browse Honey</Link>
            </div>
        );
    }

    const submit = async (e) => {
        e.preventDefault();
        if (placing) return; // extra guard against double-click race
        setErr(null);
        setPlacing(true);
        try {
            const { data } = await api.post("/checkout", {
                items: items.map(i => ({ product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity })),
                shipping_address: form,
                coupon_code: couponCode || null,
                idempotency_key: idempotencyKey,
            });
            clear();
            toast.success("Order placed");
            nav(`/checkout/success/${data.order_number}`);
        } catch (e) {
            setErr(formatApiError(e.response?.data?.detail) || e.message);
        } finally {
            setPlacing(false);
        }
    };

    const field = (name, label, extra = {}) => (
        <label className="block">
            <span className="eyebrow">{label}</span>
            <input
                data-testid={`checkout-${name}`}
                required
                value={form[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                className="mt-1.5 w-full h-11 px-3 rounded-md border border-brand-border bg-white text-brand-bark focus:outline-none focus:border-brand-moss"
                {...extra}
            />
        </label>
    );

    return (
        <div className="container-hf py-12 grid md:grid-cols-12 gap-10">
            <form onSubmit={submit} className="md:col-span-7">
                <div className="eyebrow">Checkout</div>
                <h1 className="mt-2 font-display text-3xl md:text-4xl text-brand-bark">Shipping details</h1>
                <div className="mt-8 grid sm:grid-cols-2 gap-5">
                    {field("full_name", "Full Name")}
                    {field("phone", "Phone", { type: "tel", inputMode: "tel" })}
                    <div className="sm:col-span-2">{field("email", "Email", { type: "email" })}</div>
                    <div className="sm:col-span-2">{field("line1", "Address Line 1")}</div>
                    <div className="sm:col-span-2">
                        <label className="block">
                            <span className="eyebrow">Address Line 2 <span className="text-brand-bark-2 normal-case tracking-normal">(optional)</span></span>
                            <input value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} className="mt-1.5 w-full h-11 px-3 rounded-md border border-brand-border bg-white" />
                        </label>
                    </div>
                    {field("city", "City")}
                    {field("state", "State")}
                    {field("postal_code", "Postal Code")}
                    <label className="block">
                        <span className="eyebrow">Country</span>
                        <input value={form.country} readOnly className="mt-1.5 w-full h-11 px-3 rounded-md border border-brand-border bg-brand-sand text-brand-bark-2" />
                    </label>
                </div>

                <div className="mt-10 border border-brand-border rounded-md p-5 bg-white">
                    <div className="eyebrow">Payment</div>
                    <div className="mt-3 flex items-start gap-3">
                        <div className="mt-1 h-4 w-4 rounded-full border-2 border-brand-moss bg-brand-moss" aria-hidden="true" />
                        <div>
                            <div className="text-brand-bark font-medium">Pay on Delivery / Payment Pending <span className="text-[10px] uppercase tracking-[0.2em] text-brand-amber ml-1">(dev)</span></div>
                            <div className="text-xs text-brand-bark-2 mt-1">The real payment gateway will be added later. Your order is placed as <span className="font-mono">Payment Pending</span> for now.</div>
                        </div>
                    </div>
                </div>

                {err && (
                    <div role="alert" className="mt-6 flex gap-3 items-start bg-red-50 border border-red-200 rounded-md p-4">
                        <AlertTriangle className="h-5 w-5 text-red-700 mt-0.5" />
                        <div className="text-sm text-red-800">{err}</div>
                    </div>
                )}

                <button data-testid="place-order-btn" disabled={placing} className="btn-primary mt-8 w-full sm:w-auto disabled:opacity-60">
                    {placing ? "Placing order…" : "Place Order"}
                </button>
                <p className="text-xs text-brand-bark-2 mt-3">You'll receive an order number to track your order. Guest checkout — no account required.</p>
            </form>

            <aside className="md:col-span-5">
                <div className="hf-card p-6">
                    <div className="eyebrow">Your Order</div>
                    <ul className="mt-4 divide-y divide-brand-border">
                        {items.map((i) => (
                            <li key={`${i.product_id}::${i.variant_id}`} className="py-3 flex gap-3">
                                <div className="h-14 w-14 bg-brand-sand rounded-sm overflow-hidden shrink-0">
                                    {i.image && <img src={i.image} alt={i.product_name} className="h-full w-full object-cover" />}
                                </div>
                                <div className="flex-1">
                                    <div className="text-sm text-brand-bark">{i.product_name}</div>
                                    <div className="text-xs text-brand-bark-2">{i.variant_label} × {i.quantity}</div>
                                </div>
                                <div className="font-mono text-sm text-brand-bark">{money(i.unit_price * i.quantity)}</div>
                            </li>
                        ))}
                    </ul>
                    <dl className="mt-4 space-y-2 text-sm hairline pt-4">
                        <Row l="Subtotal" v={money(priced?.subtotal || 0)} />
                        <Row l="Discount" v={priced?.discount ? `− ${money(priced.discount)}` : money(0)} />
                        <Row l="Shipping" v={money(priced?.shipping_fee || 0)} />
                    </dl>
                    <div className="hairline mt-4 pt-4 flex items-baseline justify-between">
                        <div className="text-brand-bark">Total</div>
                        <div className="font-mono text-2xl text-brand-bark">{money(priced?.total || 0)}</div>
                    </div>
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
