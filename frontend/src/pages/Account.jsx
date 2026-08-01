import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, money } from "@/lib/api";
import { usePageMeta } from "@/hooks/usePageMeta";

export default function Account() {
    usePageMeta({ title: "My Account", noindex: true });
    const { user, loading, logout } = useAuth();
    const [orders, setOrders] = useState([]);
    useEffect(() => { if (user) api.get("/my/orders").then(({ data }) => setOrders(data)).catch(() => {}); }, [user]);
    if (loading) return <div className="container-hf py-24 text-brand-bark-2">Loading…</div>;
    if (!user) return <Navigate to="/login" replace state={{ from: "/account" }} />;
    return (
        <div className="container-hf py-12">
            <div className="flex items-start justify-between gap-6 flex-wrap">
                <div>
                    <div className="eyebrow">My Account</div>
                    <h1 className="mt-2 font-display text-4xl text-brand-bark">Hello, {user.name}</h1>
                    <p className="mt-2 text-brand-bark-2 text-sm">{user.email} · <span className="font-mono">{user.role}</span></p>
                </div>
                <button data-testid="logout-btn" onClick={logout} className="btn-outline">Sign out</button>
            </div>
            <section className="mt-10">
                <div className="eyebrow">Orders</div>
                <div className="mt-4 hf-card overflow-hidden">
                    {orders.length === 0 ? (
                        <div className="p-8 text-center text-brand-bark-2 text-sm">You have no orders yet. <Link to="/shop" className="text-brand-moss">Start shopping →</Link></div>
                    ) : (
                        <table className="w-full text-sm">
                            <thead className="bg-brand-sand/50 text-left text-brand-bark-2">
                                <tr>
                                    <th className="p-3">Order</th><th className="p-3">Status</th><th className="p-3">Total</th><th className="p-3"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {orders.map((o) => (
                                    <tr key={o._id} className="border-t border-brand-border">
                                        <td className="p-3 font-mono">{o.order_number}</td>
                                        <td className="p-3"><span className="font-mono text-xs">{o.status}</span></td>
                                        <td className="p-3 font-mono">{money(o.total)}</td>
                                        <td className="p-3 text-right"><Link className="text-brand-moss" to={`/track-order?order=${o.order_number}`}>Track</Link></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </section>
            {user.role === "admin" && (
                <section className="mt-10">
                    <Link to="/admin" data-testid="go-admin" className="btn-primary">Open Admin Panel</Link>
                </section>
            )}
        </div>
    );
}
