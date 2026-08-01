import { useEffect } from "react";

/**
 * Manage per-page SEO: title, description, canonical, robots noindex,
 * Open Graph tags, and a single JSON-LD structured-data block.
 *
 * Cleanup restores the prior document.title only. Meta/link updates use
 * `setAttribute` on shared nodes so entering a new page overrides them.
 */
function ensureMeta(name, attr = "name") {
    let el = document.head.querySelector(`meta[${attr}="${name}"]`);
    if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
    }
    return el;
}

function ensureLink(rel) {
    let el = document.head.querySelector(`link[rel="${rel}"]`);
    if (!el) {
        el = document.createElement("link");
        el.setAttribute("rel", rel);
        document.head.appendChild(el);
    }
    return el;
}

const JSONLD_ID = "hf-jsonld";

export function usePageMeta({
    title,
    description,
    noindex = false,
    canonical,
    ogImage,
    ogType = "website",
    jsonLd,
} = {}) {
    useEffect(() => {
        const prevTitle = document.title;
        if (title) document.title = `${title} — Honique Farms`;

        const robots = ensureMeta("robots");
        robots.setAttribute("content", noindex ? "noindex, nofollow" : "index, follow");

        if (description) {
            ensureMeta("description").setAttribute("content", description);
        }

        const url = canonical || window.location.origin + window.location.pathname;
        ensureLink("canonical").setAttribute("href", url);

        // Open Graph
        ensureMeta("og:title", "property").setAttribute("content", title ? `${title} — Honique Farms` : "Honique Farms");
        ensureMeta("og:type", "property").setAttribute("content", ogType);
        ensureMeta("og:url", "property").setAttribute("content", url);
        if (description) ensureMeta("og:description", "property").setAttribute("content", description);
        if (ogImage) ensureMeta("og:image", "property").setAttribute("content", ogImage);
        ensureMeta("twitter:card").setAttribute("content", "summary_large_image");

        // JSON-LD
        let ld = document.getElementById(JSONLD_ID);
        if (jsonLd) {
            if (!ld) {
                ld = document.createElement("script");
                ld.type = "application/ld+json";
                ld.id = JSONLD_ID;
                document.head.appendChild(ld);
            }
            ld.textContent = JSON.stringify(jsonLd);
        } else if (ld) {
            ld.remove();
        }

        return () => {
            document.title = prevTitle;
            const stale = document.getElementById(JSONLD_ID);
            if (stale) stale.remove();
        };
    }, [title, description, noindex, canonical, ogImage, ogType, JSON.stringify(jsonLd || null)]);
}
