# 10pm crafts website

See `README.md` for how the site is built and `photos/README.md` for adding projects.

## SEO: part of every change

Yannis asked for SEO to be applied with every change to this site, without having to ask again.

1. **Every page, in both languages,** needs its own title and description. They live in `seo` in `src/content.mjs`; project pages build theirs from `info.json` (`title`, `summary`).
2. **Say "acoustic" / "ακουστικός"** (or "sound" / "ηχητικός") next to "diffuser" in titles, headings and descriptions. On its own, "diffuser" finds aroma diffusers. Useful terms: acoustic diffuser, sound diffuser, acoustic panel, wooden, handmade; ακουστικός διαχυτής, διαχυτής ήχου, ακουστικά πάνελ. Never claim soundproofing (ηχομόνωση): diffusers do not do that.
3. **New project:** write `title`, `summary` and, when Yannis gives the facts, `size`, `description` and `price` in English and Greek. Say what the picture shows. Never invent dimensions, prices or acoustic measurements.
4. **Price:** a real price in euros (`"€350"`) automatically adds Google product data. "On request" does not, because Google rejects products without a price.
5. **Unfinished pages** stay `hidden: true`, which keeps them out of Google and the sitemap.
6. **Do not change a published address** (folder name, `slug`). If it is unavoidable, leave a redirect page at the old one.
7. Write for people first: no keyword lists, no repeated phrases, no invented reviews.
8. Before pushing run `npm run build && npm run seo`. Fix every error and look at the warnings.
