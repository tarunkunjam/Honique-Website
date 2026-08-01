import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { usePageMeta } from "@/hooks/usePageMeta";

export function Login() {
    usePageMeta({ title: "Sign in", noindex: true });
    const { login } = useAuth();
    const nav = useNavigate();
    const loc = useLocation();
    const [f, setF] = useState({ email: "", password: "" });
    const [err, setErr] = useState(null);
    const [busy, setBusy] = useState(false);
    const submit = async (e) => {
        e.preventDefault(); setBusy(true); setErr(null);
        try {
            const u = await login(f.email, f.password);
            toast.success("Signed in");
            const to = loc.state?.from || (u.role === "admin" ? "/admin" : "/account");
            nav(to);
        } catch (e) {
            setErr(formatApiError(e.response?.data?.detail) || e.message);
        } finally { setBusy(false); }
    };
    return (
        <AuthShell title="Sign in" sub="Welcome back to Honique Farms.">
            <form onSubmit={submit} className="space-y-4">
                <Field label="Email" type="email" name="email" val={f.email} onChange={(v) => setF({ ...f, email: v })} testid="login-email" />
                <Field label="Password" type="password" name="password" val={f.password} onChange={(v) => setF({ ...f, password: v })} testid="login-password" />
                {err && <div className="text-sm text-red-700">{err}</div>}
                <button data-testid="login-submit" disabled={busy} className="btn-primary w-full">{busy ? "Signing in…" : "Sign in"}</button>
            </form>
            <div className="mt-6 flex items-center justify-between text-sm">
                <Link to="/forgot-password" className="text-brand-moss">Forgot password?</Link>
                <Link to="/register" className="text-brand-moss">Create an account</Link>
            </div>
        </AuthShell>
    );
}

export function Register() {
    usePageMeta({ title: "Create account", noindex: true });
    const { register } = useAuth();
    const nav = useNavigate();
    const [f, setF] = useState({ name: "", email: "", password: "" });
    const [err, setErr] = useState(null);
    const [busy, setBusy] = useState(false);
    const submit = async (e) => {
        e.preventDefault(); setBusy(true); setErr(null);
        try {
            await register(f.email, f.password, f.name);
            toast.success("Account created");
            nav("/account");
        } catch (e) {
            setErr(formatApiError(e.response?.data?.detail) || e.message);
        } finally { setBusy(false); }
    };
    return (
        <AuthShell title="Create account" sub="Save your details for faster checkout.">
            <form onSubmit={submit} className="space-y-4">
                <Field label="Name" name="name" val={f.name} onChange={(v) => setF({ ...f, name: v })} testid="register-name" />
                <Field label="Email" type="email" name="email" val={f.email} onChange={(v) => setF({ ...f, email: v })} testid="register-email" />
                <Field label="Password (min 8 chars)" type="password" name="password" val={f.password} onChange={(v) => setF({ ...f, password: v })} testid="register-password" />
                {err && <div className="text-sm text-red-700">{err}</div>}
                <button data-testid="register-submit" disabled={busy} className="btn-primary w-full">{busy ? "Creating…" : "Create account"}</button>
            </form>
            <div className="mt-6 text-sm">Already have an account? <Link to="/login" className="text-brand-moss">Sign in</Link></div>
        </AuthShell>
    );
}

export function ForgotPassword() {
    usePageMeta({ title: "Reset password", noindex: true });
    const [email, setEmail] = useState("");
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);
    const submit = async (e) => {
        e.preventDefault(); setBusy(true);
        try { await api.post("/auth/forgot-password", { email }); setDone(true); }
        catch { setDone(true); }
        finally { setBusy(false); }
    };
    return (
        <AuthShell title="Reset password" sub="We'll email a reset link if this account exists.">
            {done ? (
                <div className="text-sm text-brand-bark-2">If an account exists for <span className="font-mono">{email}</span>, a reset link has been sent. (In dev, check backend logs.)</div>
            ) : (
                <form onSubmit={submit} className="space-y-4">
                    <Field label="Email" type="email" name="email" val={email} onChange={setEmail} testid="forgot-email" />
                    <button data-testid="forgot-submit" disabled={busy} className="btn-primary w-full">{busy ? "Sending…" : "Send reset link"}</button>
                </form>
            )}
        </AuthShell>
    );
}

function AuthShell({ title, sub, children }) {
    return (
        <div className="container-hf py-16 max-w-md">
            <div className="eyebrow">Account</div>
            <h1 className="mt-2 font-display text-4xl text-brand-bark">{title}</h1>
            {sub && <p className="mt-2 text-brand-bark-2">{sub}</p>}
            <div className="hf-card p-6 mt-8 bg-white">{children}</div>
        </div>
    );
}

function Field({ label, name, type = "text", val, onChange, testid }) {
    return (
        <label className="block">
            <span className="eyebrow">{label}</span>
            <input
                data-testid={testid}
                type={type}
                name={name}
                required
                value={val}
                onChange={(e) => onChange(e.target.value)}
                className="mt-1.5 w-full h-11 px-3 rounded-md border border-brand-border bg-white text-brand-bark focus:outline-none focus:border-brand-moss"
            />
        </label>
    );
}
