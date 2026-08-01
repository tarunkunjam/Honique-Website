import { useEffect } from "react";

/**
 * Set per-page document.title and (optional) noindex meta.
 * Keeps admin/cart/checkout/account/auth out of search engines.
 */
export function usePageMeta({ title, noindex = false } = {}) {
    useEffect(() => {
        const prev = document.title;
        if (title) document.title = `${title} — Honique Farms`;

        let meta = document.querySelector('meta[name="robots"]');
        const hadMeta = !!meta;
        const prevContent = meta?.getAttribute("content");
        if (noindex) {
            if (!meta) {
                meta = document.createElement("meta");
                meta.setAttribute("name", "robots");
                document.head.appendChild(meta);
            }
            meta.setAttribute("content", "noindex, nofollow");
        }

        return () => {
            document.title = prev;
            if (noindex && meta) {
                if (hadMeta) meta.setAttribute("content", prevContent || "");
                else meta.remove();
            }
        };
    }, [title, noindex]);
}
