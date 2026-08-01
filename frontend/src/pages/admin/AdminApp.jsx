import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, Route, Routes, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, money } from "@/lib/api";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LayoutDashboard, Package, BookOpen, Sprout, Bug, Sparkles, Tag, FileText, ScrollText, Settings as SettingsIcon, ShoppingCart, LogOut } from "lucide-react";
import { usePageMeta } from "@/hooks/usePageMeta";

const COLLECTIONS = [
    { key: "products", label: "Products", icon: Package, fields: ["name", "slug", "honey_type", "status", "featured", "primary_floral_source_slug"] },
    { key: "categories", label: "Categories", icon: Tag, fields: ["name", "slug", "display_order", "is_active"] },
    { key: "articles", label: "Articles", icon: FileText, fields: ["title", "slug", "category_slug", "status", "featured"] },
    { key: "flora", label: "Flora", icon: Sprout, fields: ["common_name", "scientific_name", "slug", "status"] },
    { key: "bees", label: "Bee Species", icon: Bug, fields: ["common_name", "scientific_name", "slug", "status"] },
    { key: "myths", label: "Myths & Facts", icon: Sparkles, fields: ["myth", "fact", "category", "is_active"] },
    { key: "batches", label: "Batches", icon: ScrollText, fields: ["batch_code", "product_slug", "harvest_period", "general_region", "is_public"] },
    { key: "field-stories", label: "Field Stories", icon: BookOpen, fields: ["title", "slug", "date", "status"] },
    { key: "coupons", label: "Coupons", icon: Tag, fields: ["code", "kind", "value", "min_order", "is_active"] },
    { key: "settings", label: "Site Settings", icon: SettingsIcon, fields: ["key", "value", "description"] },
];

export default function AdminApp() {
    usePageMeta({ title: "Admin", noindex: true });
    const { user, loading, logout } = useAuth();
    if (loading) return <div className="container-hf py-24 text-brand-bark-2">Loading…</div>;
    if (!user) return <Navigate to="/login" replace state={{ from: "/admin" }} />;
    if (user.role !== "admin") return <Navigate to="/" replace />;

    return (
        <div className="min-h-screen bg-brand-bone">
            <header className="border-b border-brand-border bg-white">
                <div className="container-hf h-14 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link to="/" className="font-display text-2xl text-brand-bark">Honique</Link>
                        <span className="eyebrow">Admin</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                        <Link to="/" className="text-brand-bark-2 hover:text-brand-moss">View site</Link>
                        <button onClick={logout} className="inline-flex items-center gap-1 text-brand-bark-2 hover:text-red-700"><LogOut className="h-4 w-4" /> Sign out</button>
                    </div>
                </div>
            </header>
            <div className="grid md:grid-cols-[220px_1fr]">
                <aside className="border-r border-brand-border bg-white md:min-h-[calc(100vh-56px)] p-3">
                    <SideLink to="/admin" label="Dashboard" icon={LayoutDashboard} end />
                    <SideLink to="/admin/orders" label="Orders" icon={ShoppingCart} />
                    <div className="mt-4 pt-3 hairline">
                        <div className="px-3 py-2 eyebrow text-brand-bark-2">Catalog & Content</div>
                        {COLLECTIONS.map(c => <SideLink key={c.key} to={`/admin/${c.key}`} label={c.label} icon={c.icon} />)}
                    </div>
                </aside>
                <main className="p-6 md:p-8">
                    <Routes>
                        <Route index element={<AdminDashboard />} />
                        <Route path="orders" element={<AdminOrders />} />
                        <Route path=":name" element={<CollectionPage />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
}

function SideLink({ to, label, icon: Icon, end }) {
    return (
        <NavLink to={to} end={end} className={({ isActive }) =>
            `flex items-center gap-2 px-3 py-2 rounded-md text-sm ${isActive ? "bg-brand-sand text-brand-moss" : "text-brand-bark hover:bg-brand-sand"}`
        }>
            <Icon className="h-4 w-4" /> {label}
        </NavLink>
    );
}

function AdminDashboard() {
    const [d, setD] = useState(null);
    useEffect(() => { api.get("/admin/dashboard").then(({ data }) => setD(data)).catch(() => {}); }, []);
    if (!d) return <div className="text-brand-bark-2">Loading…</div>;
    return (
        <div>
            <h1 className="font-display text-3xl text-brand-bark">Dashboard</h1>
            <div className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-4">
                <Stat l="Orders" v={d.total_orders} />
                <Stat l="Pending" v={d.pending_orders} />
                <Stat l="Customers" v={d.total_customers} />
                <Stat l="Products" v={d.total_products} />
                <Stat l="Articles" v={d.total_articles} />
            </div>
            <div className="mt-8 grid md:grid-cols-2 gap-6">
                <div className="hf-card p-5 bg-white">
                    <div className="eyebrow">Recent orders</div>
                    <ul className="mt-4 divide-y divide-brand-border">
                        {d.recent_orders?.length ? d.recent_orders.map(o => (
                            <li key={o._id} className="py-3 flex items-center justify-between">
                                <div>
                                    <div className="font-mono text-sm">{o.order_number}</div>
                                    <div className="text-xs text-brand-bark-2">{o.status} · {o.payment_status}</div>
                                </div>
                                <div className="font-mono text-sm">{money(o.total)}</div>
                            </li>
                        )) : <li className="py-4 text-sm text-brand-bark-2">No orders yet.</li>}
                    </ul>
                </div>
                <div className="hf-card p-5 bg-white">
                    <div className="eyebrow">Low stock</div>
                    <ul className="mt-4 divide-y divide-brand-border">
                        {d.low_stock?.length ? d.low_stock.map((s, i) => (
                            <li key={i} className="py-3 flex items-center justify-between text-sm">
                                <div>{s.product} <span className="text-brand-bark-2">· {s.variant}</span></div>
                                <div className="font-mono">{s.stock}</div>
                            </li>
                        )) : <li className="py-4 text-sm text-brand-bark-2">All variants comfortably stocked.</li>}
                    </ul>
                </div>
            </div>
        </div>
    );
}

function Stat({ l, v }) {
    return (
        <div className="hf-card p-5 bg-white">
            <div className="eyebrow">{l}</div>
            <div className="mt-2 font-display text-3xl text-brand-bark">{v}</div>
        </div>
    );
}

function CollectionPage() {
    const { name } = useParams();
    const cfg = COLLECTIONS.find(c => c.key === name);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [editing, setEditing] = useState(null);
    const [creating, setCreating] = useState(false);

    const load = () => {
        setLoading(true);
        api.get(`/admin/collections/${name}`).then(({ data }) => setRows(data)).finally(() => setLoading(false));
    };
    useEffect(() => { if (name) load(); /* eslint-disable-next-line */ }, [name]);

    if (!cfg) return <div>Unknown collection.</div>;

    const del = async (id) => {
        if (!window.confirm("Delete this record?")) return;
        try { await api.delete(`/admin/collections/${name}/${id}`); toast.success("Deleted"); load(); }
        catch (e) { toast.error("Delete failed"); }
    };

    return (
        <div>
            <div className="flex items-center justify-between gap-3">
                <h1 className="font-display text-3xl text-brand-bark">{cfg.label}</h1>
                <button data-testid={`admin-${name}-new`} className="btn-primary" onClick={() => setCreating(true)}>+ New</button>
            </div>
            <div className="mt-6 hf-card overflow-x-auto bg-white">
                <table className="w-full text-sm">
                    <thead className="bg-brand-sand/50 text-left text-brand-bark-2">
                        <tr>
                            {cfg.fields.map(f => <th key={f} className="p-3">{f}</th>)}
                            <th className="p-3 w-1"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={cfg.fields.length + 1} className="p-6 text-brand-bark-2">Loading…</td></tr>
                        ) : rows.length === 0 ? (
                            <tr><td colSpan={cfg.fields.length + 1} className="p-6 text-brand-bark-2">No records.</td></tr>
                        ) : rows.map(r => (
                            <tr key={r._id} className="border-t border-brand-border hover:bg-brand-sand/30">
                                {cfg.fields.map(f => (
                                    <td key={f} className="p-3 align-top max-w-[280px] truncate">{formatCell(r[f])}</td>
                                ))}
                                <td className="p-3 align-top text-right whitespace-nowrap">
                                    <button className="text-brand-moss text-sm mr-3" onClick={() => setEditing(r)}>Edit</button>
                                    <button className="text-red-700 text-sm" onClick={() => del(r._id)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {(editing || creating) && (
                <RecordEditor
                    collection={name}
                    record={editing}
                    onClose={() => { setEditing(null); setCreating(false); }}
                    onSaved={() => { setEditing(null); setCreating(false); load(); }}
                />
            )}
        </div>
    );
}

function formatCell(v) {
    if (v === null || v === undefined) return <span className="text-brand-bark-2">—</span>;
    if (typeof v === "boolean") return v ? "Yes" : "No";
    if (typeof v === "object") return JSON.stringify(v).slice(0, 80);
    return String(v);
}

function RecordEditor({ collection, record, onClose, onSaved }) {
    const isNew = !record;
    const [text, setText] = useState(() => JSON.stringify(record ? stripInternal(record) : minimalTemplate(collection), null, 2));
    const [saving, setSaving] = useState(false);
    const [err, setErr] = useState(null);

    const save = async () => {
        setSaving(true); setErr(null);
        try {
            const body = JSON.parse(text);
            if (isNew) await api.post(`/admin/collections/${collection}`, body);
            else await api.put(`/admin/collections/${collection}/${record._id}`, body);
            toast.success(isNew ? "Created" : "Updated");
            onSaved();
        } catch (e) {
            setErr(e.response?.data?.detail || e.message);
        } finally { setSaving(false); }
    };

    return (
        <Dialog open onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{isNew ? "New record" : "Edit record"}</DialogTitle>
                </DialogHeader>
                <p className="text-xs text-brand-bark-2">Edit the JSON directly. Nested fields (variants, images, faqs) are supported.</p>
                <textarea data-testid="admin-record-json" value={text} onChange={(e) => setText(e.target.value)} rows={22} className="w-full font-mono text-xs p-3 rounded-md border border-brand-border bg-brand-sand/30" />
                {err && <div className="text-sm text-red-700">{typeof err === "string" ? err : JSON.stringify(err)}</div>}
                <div className="flex justify-end gap-2">
                    <button onClick={onClose} className="btn-ghost">Cancel</button>
                    <button data-testid="admin-record-save" disabled={saving} onClick={save} className="btn-primary">{saving ? "Saving…" : "Save"}</button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function stripInternal(r) {
    const { _id, created_at, updated_at, ...rest } = r;
    return rest;
}

function minimalTemplate(name) {
    const t = {
        products: { name: "New Honey", slug: "new-honey", category_slug: "honey", honey_type: "monofloral", status: "active", featured: false, variants: [{ id: "", sku: "NEW-250", weight_grams: 250, label: "250 g", mrp: 549, price: 449, stock: 20, is_active: true }], images: [] },
        categories: { name: "", slug: "", is_active: true, display_order: 0 },
        articles: { title: "", slug: "", category_slug: "honey", body: "", status: "published", featured: false },
        flora: { common_name: "", scientific_name: "", slug: "", description: "", images: [], status: "published" },
        bees: { common_name: "", scientific_name: "", slug: "", images: [], status: "published" },
        myths: { myth: "", fact: "", category: "general", is_active: true, display_order: 0 },
        batches: { batch_code: "HF-XXX-000", product_slug: "", is_public: true },
        "field-stories": { title: "", slug: "", body: "", status: "published" },
        coupons: { code: "WELCOME10", kind: "percent", value: 10, min_order: 0, is_active: true },
        settings: { key: "new_key", value: "", description: "" },
    };
    return t[name] || {};
}

function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [statusFilter, setStatusFilter] = useState("");
    const load = () => api.get("/admin/orders").then(({ data }) => setOrders(data));
    useEffect(() => { load(); }, []);
    const visible = statusFilter ? orders.filter(o => o.status === statusFilter) : orders;
    const updateStatus = async (id, status) => {
        try { await api.put(`/admin/orders/${id}/status`, { status }); toast.success("Order updated"); load(); }
        catch { toast.error("Failed"); }
    };
    const STATUSES = ["created", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"];
    return (
        <div>
            <div className="flex items-center justify-between gap-3">
                <h1 className="font-display text-3xl text-brand-bark">Orders</h1>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 px-3 rounded-md border border-brand-border bg-white text-sm">
                    <option value="">All statuses</option>
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>
            <div className="mt-6 hf-card overflow-x-auto bg-white">
                <table className="w-full text-sm">
                    <thead className="bg-brand-sand/50 text-left text-brand-bark-2">
                        <tr>
                            <th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Total</th>
                            <th className="p-3">Payment</th><th className="p-3">Status</th><th className="p-3"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {visible.length === 0 ? (
                            <tr><td colSpan={6} className="p-6 text-brand-bark-2">No orders.</td></tr>
                        ) : visible.map(o => (
                            <tr key={o._id} className="border-t border-brand-border">
                                <td className="p-3 font-mono">{o.order_number}</td>
                                <td className="p-3">{o.shipping_address?.full_name}<div className="text-xs text-brand-bark-2">{o.shipping_address?.email}</div></td>
                                <td className="p-3 font-mono">{money(o.total)}</td>
                                <td className="p-3 font-mono text-xs">{o.payment_status}</td>
                                <td className="p-3">
                                    <select value={o.status} onChange={(e) => updateStatus(o._id, e.target.value)} className="h-8 px-2 rounded-md border border-brand-border bg-white text-xs">
                                        {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </td>
                                <td className="p-3 text-right"><Link className="text-brand-moss text-sm" to={`/track-order?order=${o.order_number}`}>View</Link></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
