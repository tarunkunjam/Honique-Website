import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { api, money } from "@/lib/api";
import { CheckCircle2 } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function CheckoutSuccess() {
    usePageMeta({ title: "Order placed", noindex: true });
    const { orderNumber } = useParams();
    const [order, setOrder] = useState(null);
    useEffect(() => {
        // On success page we don't have email server-authoritatively bound here;
        // the order-detail request will 404 for guests without email — that's fine,
        // this page shows the number and directs to Track Order for full details.
        api.get(`/orders/${orderNumber}`).then(({ data }) => setOrder(data)).catch(() => setOrder(null));
    }, [orderNumber]);

    return (
        <div className="container-hf py-16 max-w-3xl">
            <div className="hf-card p-8 text-center">
                <CheckCircle2 className="h-10 w-10 mx-auto text-brand-moss" />
                <div className="eyebrow mt-4">Order placed</div>
                <h1 className="mt-2 font-display text-3xl md:text-4xl text-brand-bark">Thank you.</h1>
                <p className="mt-3 text-brand-bark-2 max-w-lg mx-auto">Your order has been recorded with status <span className="font-mono">Payment Pending</span>. A real payment gateway will be added in a later phase.</p>
                <div className="mt-6 font-mono text-brand-bark">Order #: <span data-testid="order-number">{orderNumber}</span></div>
                {order && order !== false && (
                    <div className="mt-6 text-sm text-brand-bark-2">Total: <span className="font-mono text-brand-bark">{money(order.total)}</span></div>
                )}
                <div className="mt-8 flex justify-center gap-3 flex-wrap">
                    <Link to={`/track-order?order=${orderNumber}`} className="btn-primary">Track order</Link>
                    <Link to="/shop" className="btn-outline">Continue shopping</Link>
                </div>
            </div>
        </div>
    );
}
