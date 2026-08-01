import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { api, money } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function TrackOrder() {
    usePageMeta({ title: "Track Order", noindex: true });
    const { user } = useAuth();
    const [params] = useSearchParams();
    const initial = params.get("order") || "";
    const [orderNo, setOrderNo] = useState(initial);
    const [email, setEmail] = useState("");
    const [order, setOrder] = useState(null);
    const [err, setErr] = useState(null);
    const [loading, setLoading] = useState(false);

    const track = async (e) => {
        e && e.preventDefault();
        if (!orderNo.trim()) return;
        setLoading(true); setErr(null); setOrder(null);
        try {
            const q = email && !user ? `?email=${encodeURIComponent(email)}` : "";
            const { data } = await api.get(`/orders/${orderNo.trim()}${q}`);
            setOrder(data);
        } catch (e) {
            const detail = e.response?.data?.detail;
            setErr(user ? (detail || "Order not found") : "Order not found. Enter the email used at checkout.");
        } finally { setLoading(false); }
    };

    useEffect(() => { if (initial && user) track(); /* eslint-disable-next-line */ }, [user]);

    const steps = ["created", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered"];
    const labels = {
        created: "Order Placed", confirmed: "Confirmed", processing: "Processing",
        packed: "Packed", shipped: "Shipped", out_for_delivery: "Out for Delivery", delivered: "Delivered",
    };
    const currentIdx = order ? Math.max(0, steps.indexOf(order.status)) : -1;

    return (
        <div className="container-hf py-14 max-w-3xl">
            <div className="eyebrow">Track Order</div>
            <h1 className="mt-2 font-display text-4xl text-brand-bark">Where's your honey?</h1>
            <form onSubmit={track} className="mt-6 grid sm:grid-cols-2 gap-3 max-w-xl">
                <input data-testid="track-input" value={orderNo} onChange={(e) => setOrderNo(e.target.value)} placeholder="Order number e.g. HF260201XXXXXX" className="h-11 px-3 rounded-md border border-brand-border bg-white" />
                {!user && (
                    <input data-testid="track-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email used at checkout" className="h-11 px-3 rounded-md border border-brand-border bg-white" />
                )}
                <button data-testid="track-btn" className="btn-primary sm:col-span-2 justify-self-start" disabled={loading}>{loading ? "Checking…" : "Track"}</button>
            </form>
            {!user && <p className="mt-2 text-xs text-brand-bark-2">Guest orders require the email used at checkout for privacy.</p>}
            {err && <div className="mt-6 text-sm text-red-700">{err}</div>}
            {order && (
                <div className="mt-10 hf-card p-6">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div>
                            <div className="eyebrow">Order</div>
                            <div className="font-mono text-brand-bark">{order.order_number}</div>
                        </div>
                        <div className="text-right">
                            <div className="eyebrow">Total</div>
                            <div className="font-mono text-brand-bark">{money(order.total)}</div>
                        </div>
                    </div>
                    <div className="mt-4 text-sm">
                        <span className="eyebrow mr-3">Payment</span>
                        <span className="text-brand-bark-2 font-mono">{order.payment_status}</span>
                    </div>
                    <ol className="mt-8 grid grid-cols-1 sm:grid-cols-7 gap-3" data-testid="track-timeline">
                        {steps.map((s, i) => (
                            <li key={s} className={`p-3 rounded-md border ${i <= currentIdx ? "bg-brand-moss text-brand-bone border-brand-moss" : "bg-white text-brand-bark-2 border-brand-border"}`}>
                                <div className="font-mono text-[10px]">{String(i + 1).padStart(2, "0")}</div>
                                <div className="text-xs mt-1">{labels[s]}</div>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-6 text-xs text-brand-bark-2">
                        Order will progress as our team updates it from the admin console.
                    </div>
                </div>
            )}
            <p className="mt-8 text-sm text-brand-bark-2">Need help? <Link to="/contact" className="text-brand-moss">Contact us</Link>.</p>
        </div>
    );
}
