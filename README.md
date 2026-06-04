# ReviewAnalyzer by Sharim Studios

A premium, lightweight Google Maps Review analysis, translation, and action reporting dashboard.

## 🚀 Features
- **Instant Processing**: Paste raw JSON data from any Google Maps review scraper (Apify, Outscraper, etc.) to instantly parse business profiles and reviews.
- **Auto-Sentiment Categorization**: Automatically categorizes reviews based on star ratings (Positive 4-5★, Moderate 3★, Negative 1-2★) for 100% free sentiment analysis.
- **Massive Keyword Search**: Custom search bar + instant negative filter pills to flag reviews mentioning specific issues:
  - 👤 **Service / Staff** (rude, manager, staff, ignored, etc.)
  - ⏳ **Wait Time / Delay** (slow, wait, late, delay, etc.)
  - 🧹 **Cleanliness / Quality** (dirty, smell, clean, hair, etc.)
  - 💰 **Price / Value** (expensive, overpriced, ripoff, charge, etc.)
  - ⚠️ **Severe Negatives** (worst, terrible, bad, scam, etc.)
- **Free Automatic Translation**: Automatically detects and translates non-English reviews into English using a public, rate-limited, CORS-enabled translation API. Renders translations side-by-side or stacked inline with a visual label.
- **Review Action Tracker**: Mark individual negative reviews as "Addressed" (strikes through text and fades card) to track your progress one-by-one.
- **Document Export**: Download a fully styled Action Report (`.txt` or `.md`) containing business overview stats and a list of target negative reviews to send directly to your business clients.
- **CSV & Clipboard Sync**: Quick export to standard CSV spreadsheets or click to copy clean columns directly into Google Sheets.

---

## 💻 Local Development

To run the project locally on your machine:

1. **Open this folder** in your code editor or file system.
2. Since this application uses standard HTML, CSS, and Vanilla Javascript, you can run it directly:
   - Double-click the `index.html` file to open it in any browser, or
   - Spin up a local development server (e.g. using VS Code's Live Server extension, or Python: `python -m http.server 8000`, or Node: `npx serve .`).
3. Set this directory as your active workspace in your AI development assistant.

---

## 🌐 Deploy to GitHub Pages (For Free Hosting)

Because this application does not use external backend frameworks (it runs 100% in the client browser), you can host it live on GitHub Pages for free!

### Step 1: Create a GitHub Repository
1. Go to [github.com](https://github.com/) and log in.
2. Click the green **"New"** button to create a new repository.
3. Name your repository (e.g., `gmaps-review-analyzer`).
4. Set the repository to **Public** (required for free GitHub Pages).
5. Leave "Add a README", "Add .gitignore", and "Choose a license" **unchecked** (we already have them).
6. Click **Create repository**.

### Step 2: Push your code to GitHub
Open your terminal (PowerShell or Git Bash) inside this project folder `C:\Users\msi\.gemini\antigravity\scratch\gmaps-review-analyzer` and run the following commands:

```bash
# Verify Git status
git status

# Add all files to staging
git add .

# Commit your files
git commit -m "Initial commit of ReviewAnalyzer"

# Rename branch to main
git branch -M main

# Link your local project to the GitHub repo (Replace with your actual GitHub URL!)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push your code to GitHub
git push -u origin main
```

### Step 3: Turn on GitHub Pages
1. On your GitHub repository page, click the **Settings** tab (gear icon at the top).
2. On the left sidebar, click **Pages**.
3. Under the **"Build and deployment"** section:
   - Source: **Deploy from a branch**
   - Branch: **main** | Folder: **/ (root)**
4. Click the **Save** button.
5. Wait about 1-2 minutes. Refresh the page, and GitHub will display your live URL at the top (e.g., `https://your-username.github.io/gmaps-review-analyzer/`).

---
Built with ❤️ by [sharimstudios.com](https://sharimstudios.com)
