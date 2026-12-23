# AlgoPath — DSA 619 & Core CS Prep Hub

Zero-dependency full-stack placement preparation platform built with vanilla HTML/CSS/JS and a Python standard-library + SQLite backend.

## Included Modules

- **DSA (619 problems)** across 24 topics (`data.js`, `cpp_templates.js`, `catalog_meta.json`)
  - 5-tab problem workspace with C++17 + STL templates, hints, comprehension quiz, doubts, follow-ups, spaced-repetition grading (`[1, 3, 7, 14, 30, 60]` days), confidence ratings, mistake tracking, and saved C++ drafts
  - Company-asked tags (23 global + 18 Indian companies), curated sheets (`A2Z`, `Master Patterns 180`, `Top 150`, `Quick 75`, `Blind 75`), Custom Lists, Planly Roadmap Generator, POTD, Pattern Library (72 patterns), Pattern Quiz (30 Qs), Mock Interview, OA Test (50 Qs), Leaderboard, Insights, and Admin Console
- **Core CS & Placement Subjects** (embedded via unified dark/light theme):
  - **SQL & DBMS** (`DBMS.html`) — includes **Full Notes (PDF)** tab with exact verbatim notes + original rendered pages/diagrams (`DBMS_Full_Notes.pdf`, 20 lectures / 63 content pages)
  - **Operating System** (`Operating System.html`) — includes **Full Notes (PDF)** tab with exact verbatim notes + original rendered pages/diagrams (`os-notes-babbar_compress.pdf`, 30 lectures / 66 content pages)
  - **Aptitude**, **Computer Networks**, **OOPs & LLD**, **Deep Learning / RAG / GenAI**

## Run Locally

Requires Python 3.10+ (no external packages needed).

```bash
export DSA_ADMIN_PASSWORD="your-strong-password"
export PORT=8000
python3 server.py
```

Open `http://localhost:8000/` in your browser.

## Environment Variables

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `8000` | HTTP server port |
| `DSA_ADMIN_PASSWORD` | *(override in production)* | Admin bootstrap password for the seeded admin account |

## Deployment Notes (AWS)

Before deploying publicly:
- Set a strong `DSA_ADMIN_PASSWORD` via environment variable / AWS Secrets Manager and remove any hardcoded fallback in `server.py`.
- Persist `dsa_roadmap.db` on durable storage (e.g., EBS volume) or migrate to managed Postgres/RDS for multi-instance scaling.
- Put HTTPS termination (ALB / CloudFront / Nginx + ACM) in front of `server.py`, and enable `Secure` on session cookies.
- Consider serving the 13 MB PDFs and `notes_assets/` images via S3 + CloudFront for fast page streaming.
# AlgoPath
