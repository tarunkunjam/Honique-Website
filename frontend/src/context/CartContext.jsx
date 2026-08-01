import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { api } from "@/lib/api";

const CartContext = createContext(null);
const STORAGE_KEY = "hf_cart_v1";

export function CartProvider({ children }) {
    const [items, setItems] = useState(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch { return []; }
    });
    const [priced, setPriced] = useState(null);
    const [pricing, setPricing] = useState(false);
    const [couponCode, setCouponCode] = useState("");

    useEffect(() => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch {}
    }, [items]);

    const addItem = useCallback((product, variant, quantity = 1) => {
        setItems((prev) => {
            const key = `${product.id || product._id}::${variant.id}`;
            const idx = prev.findIndex((i) => `${i.product_id}::${i.variant_id}` === key);
            if (idx >= 0) {
                const clone = [...prev];
                clone[idx] = { ...clone[idx], quantity: clone[idx].quantity + quantity };
                return clone;
            }
            return [
                ...prev,
                {
                    product_id: product.id || product._id,
                    product_slug: product.slug,
                    product_name: product.name,
                    image: product.images?.[0]?.url,
                    variant_id: variant.id,
                    variant_label: variant.label,
                    unit_price: variant.price,
                    quantity,
                },
            ];
        });
    }, []);

    const setQty = useCallback((product_id, variant_id, qty) => {
        setItems((prev) => prev
            .map((i) => (i.product_id === product_id && i.variant_id === variant_id ? { ...i, quantity: qty } : i))
            .filter((i) => i.quantity > 0));
    }, []);

    const remove = useCallback((product_id, variant_id) => {
        setItems((prev) => prev.filter((i) => !(i.product_id === product_id && i.variant_id === variant_id)));
    }, []);

    const clear = useCallback(() => { setItems([]); setPriced(null); setCouponCode(""); }, []);

    const priceCart = useCallback(async () => {
        if (!items.length) { setPriced(null); return null; }
        setPricing(true);
        try {
            const { data } = await api.post("/cart/price", {
                items: items.map(i => ({ product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity })),
                coupon_code: couponCode || null,
            });
            setPriced(data);
            return data;
        } catch (e) {
            setPriced(null);
            throw e;
        } finally {
            setPricing(false);
        }
    }, [items, couponCode]);

    useEffect(() => { priceCart().catch(() => {}); }, [priceCart]);

    const count = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);

    return (
        <CartContext.Provider value={{ items, count, addItem, setQty, remove, clear, priced, pricing, priceCart, couponCode, setCouponCode }}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const ctx = useContext(CartContext);
    if (!ctx) throw new Error("useCart must be inside CartProvider");
    return ctx;
}
