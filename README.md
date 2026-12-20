# AhmadAI · Minimalist Founder & AI Architect Portfolio Template

![Portfolio Preview](./assets/social/portfolio-showcase.png)

A lightweight, animated, **Markdown & JSON data-driven portfolio website** built for **Ahmad Albarqawi** and structured as a reusable open-source template for founders, researchers, and engineers.

Designed for **GitHub Pages** with **zero Node.js build steps**: edit `.md` and `.json` files inside `content/`, drop media into `assets/`, and push directly to `main`.

---

## Key Features

* **Pure Separation of Template & Data:** All bio copy, career roles, open-source projects, iOS apps, academic papers, credential videos, and press cards live in human-readable Markdown (`.md`) and JSON (`.json`) files inside `./content/`.
* **Interactive Hero Simulations ([neural-canvas](https://github.com/Barqawiz/neural-canvas)):** Powered by the standalone open-source `neural-canvas` header module featuring three live AI and ML modes (`01` Loss Manifold, `02` Multi-Agent DAG, `03` 6-Agent Ring), a `Teach Me` visual guide, and automatic headline contrast protection.
* **Progressive Disclosure UX:** Keeps every card scannable with a 1-sentence summary by default while expanding smoothly on click to show full metrics, bullet points, and photography.
* **Clean Interactions & Themes:** Includes Warm Paper and Graphite Lab themes, animated metric counters, quick-jump search (`⌘K`), iOS app dock hover, RTL Arabic script support, and `prefers-reduced-motion` compliance.
* **100% Static & GitHub Pages Native:** Includes `.nojekyll` and relative asset paths so it works out of the box at `https://<username>.github.io/<repo>/` or on a custom domain (`CNAME`).

---

## Project Structure

```text
ahmadai/
├── index.html          # Main HTML shell
├── llms.txt            # Machine-readable discovery index
├── css/                # Theme variables, responsive layout, and animations
├── js/                 # Content loader, UI interactions, and offline fallback
├── content/            # site.json and Markdown (.md) portfolio entries
├── assets/             # Profile, experience, app icons, logos, and social cards
└── scripts/            # Optional helper to sync offline file:// preview
```

---

## Customizing for Your Own Portfolio

1. **Update Global Settings (`content/site.json`):**
   Edit `meta` (name, title, location, email), `quickLinks`, `metrics`, and the ordered `files` arrays under `sections`.
2. **Edit the Hero (`content/hero.md`):**
   Wrap highlighted words in `==double equals==` to apply the Oxford navy accent inside the kinetic word animation:
   ```markdown
   ---
   eyebrow: City, Country · Role & Focus
   headline: Building ==production AI== systems from research to scale.
   ---
   Short two-sentence introduction with **bold** highlights.
   ```
3. **Add or Edit Experience Roles (`content/experience/*.md`):**
   ```markdown
   ---
   company: Example AI
   role: Co-Founder & CTO · 2025 - Present
   summary: One concise sentence shown when collapsed.
   badge: Key Metric
   open: true
   image: ./assets/experience/team.png
   imageAlt: Founding team photo
   links:
     - Website ↗ | https://example.com
   ---
   - First achievement bullet with **bold metrics**.
   - Second architecture or evaluation bullet.
   ```
4. **Add Projects, Academic Papers, or Press Cards:**
   Add `.md` files in `content/projects/`, `content/academic/`, or `content/news/` and register the filename in `content/site.json`.
5. **Configure or Disable the Newsletter (`content/newsletter.md`):**
   Update `formAction`, `kitScriptSrc`, `kitUid`, and the headline/lead copy in `content/newsletter.md` (or set `enabled: false` if your fork does not use a newsletter).

---

## Local Preview & GitHub Pages Deployment

### Preview Locally
Run any static HTTP server from the repository root so `fetch('./content/...')` loads your live Markdown edits immediately:

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

*(Optional: if you also open `index.html` directly via `file://` without a local server, run `python3 scripts/sync-fallback.py` after editing `content/`.)*

### Deploy to GitHub Pages
1. Push this repository to GitHub (`main` branch).
2. In your GitHub repo, open **Settings -> Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, choose **`main`** and **`/ (root)`**, and click **Save**.
4. *(Optional Custom Domain)* Add a `CNAME` file containing your domain (for example, `ahmadai.com`) to the repository root, and update the `og:image` / `twitter:image` base URL in `index.html` to match your live domain.

---

## License

Released under the [MIT License](./LICENSE). You are welcome to use and customize this theme under the license: replace the files inside `content/` and `assets/` with your own biography and media, and please leave a link back to the original GitHub repository: https://github.com/Barqawiz/ahmadai.
