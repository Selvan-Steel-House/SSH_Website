# Editing the SSH website preview

Pages are in the root, styles in `css/`, scripts in `js/`, images in `assets/`, and editing tools in `tools/`. For published Offers and Gallery previews, run `py -m http.server 8000` from this folder and open `http://localhost:8000/`. Opening HTML directly with `file://` cannot load the published media feed.

Before publishing, run `node tools/build-public.mjs` and upload only the resulting
`build/public-…` directory. It includes an explicit list of pages/scripts/styles
and the images they reference. It excludes templates, source tools, preview
variants, and private project files. Review every photo and caption as public
before adding it. The build strips common photo metadata while keeping the
original source photos and the JPEG display rotation intact. Save public product images locally in `assets/whitehorse-products/`
instead of embedding remote download tokens.

The bundle includes a browser policy and a `_headers` file for hosts that
support that format. On any other host, configure equivalent response headers,
including anti-framing, and enforce HTTPS before considering HSTS. An edge
firewall is a separate setting on the actual hosting or DNS account; verify
the origin cannot bypass it. Do not put admin tools or customer data under
the static site's public directory.

| To change | Edit |
| --- | --- |
| Header logos | Replace assets/logo.png (Selvan Steel House) or assets/wh 3d logo.png (transparent White Horse) at the same path. |
| Browser tab icon | Replace assets/ssh-favicon-mustard-64.png with a 64 × 64 icon. The original full-size emblem is assets/selvan_logo_3d.png. |
| Colors, fonts, or shared header styling | css/site.css. The theme colors are at the top. |
| Header or footer links, phone numbers, and hours | templates/header.html or templates/footer.html. Run node tools/sync-layout.mjs afterward to update every page. |
| Main sections, Whitehorse, branch images, or carousel banners | index.html and assets/. Change the image src when you rename a file. |
| Whitehorse product cards | Copy a card inside the whitehorse-products list in index.html and update its link, image, name and price. Cards share the purple style and new-tab behavior. Prices shown are manual snapshots of the product pages. |
| Home styling and behavior | css/home.css and js/home.js. Branch dialog details and photo lists are grouped by branch in js/branches.js. |
| Branch galleries | Use assets/Store images/ for every branch's gallery photos. List each filename and its description in js/branches.js under the relevant floor's photos (or under the branch's photos for a gallery without floors). An empty photo list leaves that gallery or floor empty. |
| Storefront illustrations | Use the shared renders in assets/ (nehru-bazaar.png, tnhb.png, and hotel-mart.png) for storefronts throughout the site, including Contact Us. Keep real interior photos in the floor galleries. |
| Products, About, and Contact page content | products.html, about.html, and contact.html. Add content inside each page's main element. |
| Timeline images, years, and motion | about.html and timeline.html (legacy direct link), css/timeline.css, js/timeline.js. Home's Know More button opens about.html. Keep both timeline bodies identical. |
| Offers and Gallery pages and image loading | offers.html, gallery.html, css/gallery.css, js/website-media.js. Published uploads use images/website-media.json. The main Gallery also shows the branch and floor photos from js/branches.js. |
| Footer colors and floral pattern | css/site-footer.css and the matching SVGs in assets/. |

The layout sync tool runs only when editing the shared markup, not on the website or during browsing. Keep the generated header/footer markers in the pages. Run node tools/sync-layout.mjs --check to verify that they match the templates. Phone links stay in the footer. Edit the two yellow-ribbon announcements in templates/header.html, then sync the layout; update the optional Whitehorse logo comparison pages separately if used.

When adding a branch, give its homepage View branch button a data-branch value that matches the new entry in branches.js. The dialog links to its dedicated gallery, and the main Gallery includes it automatically. Both use the same photo lists and work in the local preview.
