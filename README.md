# AhmadAI · Minimalist Founder & AI Architect Portfolio Template

![Portfolio Preview](./assets/social/portfolio-showcase.png)

A lightweight, animated, **Markdown & JSON data-driven portfolio website** built for **Ahmad Albarqawi** and structured as a reusable open-source template for founders, researchers, and engineers.

Designed for **GitHub Pages** with **zero Node.js build steps**: edit `.md` and `.json` files inside `content/`, drop media into `assets/`, and push directly to `main`.

---

## Key Features

* **Pure Separation of Template & Data:** All bio copy, career roles, open-source projects, iOS apps, academic papers, credential videos, and press cards live in human-readable Markdown (`.md`) and JSON (`.json`) files inside `./content/`.
* **Progressive Disclosure UX:** Keeps every card scannable with a 1-sentence summary by default while expanding smoothly on click (`grid-template-rows` spring accordions) to show full technical metrics, bullet points, and photography.
* **60fps Purposeful Motion:**
  * Subtle interactive multi-agent node graph `<canvas>` in the hero.
  * Kinetic word-by-word headline entrance and cascading profile chips.
  * Scroll-spy gliding pill indicator inside the sticky glass navbar + top scroll-progress ribbon.
  * Intersection-triggered KPI counters, cascading card reveals, cursor-tracking radial spotlights, and macOS-style iOS app dock magnification.
  * Full `prefers-reduced-motion` support and RTL proportional script shaping for Arabic titles/badges.
* **100% Static & GitHub Pages Native:** Includes `.nojekyll` and relative asset paths so it works out of the box at `https://<username>.github.io/<repo>/` or on a custom domain (`CNAME`).

---

## Project Structure

```text
ahmadai/
├── .nojekyll                      # Serves all static folders & Markdown directly on GitHub Pages
├── llms.txt                       # Machine-readable agent discovery index (AI-first web standard)
├── index.html                     # Semantic HTML shell (no hardcoded portfolio entries)
├── css/
│   └── style.css                  # Minimalist Founder theme, responsive grid & animations
├── js/
│   ├── app.js                     # Client-side Frontmatter/Markdown parser, renderer & motion engine
│   └── content-fallback.js        # Optional snapshot so opening index.html via file:// also works
├── scripts/
│   └── sync-fallback.py           # Optional helper to refresh js/content-fallback.js for file:// preview
├── content/                       # EDIT THIS FOLDER TO CUSTOMIZE YOUR PORTFOLIO
│   ├── site.json                  # Name, email, nav, quick links, KPI counters & section file manifest
│   ├── hero.md                    # Hero eyebrow, kinetic headline (==accent==), and short intro
│   ├── agent-advisory.md          # AI-First, Agent Optimization (SEO -> AEO/MCP) & ChatGPT/Claude plugin cards
│   ├── experience/                # 1 Markdown file per role (rendered as expandable accordions)
│   ├── projects/                  # Open-source project Markdown cards + apps.json dock
│   ├── academic/                  # Research/talk Markdown cards + degree-credential.md video card
│   ├── news/                      # Press & media coverage Markdown cards with publication logos
│   └── newsletter.md              # Optional Kit (ConvertKit) newsletter signup card & endpoint config
└── assets/                        # ORGANIZED LOCAL MEDIA FOLDERS
    ├── profile/                   # Personal portrait / outdoor photo
    ├── experience/                # Team & milestone photos
    ├── credentials/               # Degree video (.mp4) & poster frame (.jpg)
    ├── logos/                     # Vector (.svg) and retina (.png) publication mastheads
    ├── apps/                      # App icons & talk thumbnails
    └── social/                    # Open Graph share cards (1200x630, 1200x1200, 2x Retina) & showcase preview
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
