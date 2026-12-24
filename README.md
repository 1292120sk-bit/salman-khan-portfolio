# Salman Khan — Portfolio Website

A modern, colorful, database-driven personal portfolio website built with **Node.js** and **SQLite** (zero external dependencies).

It showcases a professional profile, experience, education, skills, and a working contact form that stores messages in a real database. Content is editable through a built-in admin panel.

## ✨ Features

- **Modern, responsive UI** — colorful gradient design (indigo/blue/cyan/emerald), mobile-friendly, light/dark theme toggle
- **Real database** — Node.js built-in `node:sqlite` (no npm packages required)
- **Admin panel** — secure password-protected panel to edit profile, experience, education, skills, languages and read/delete contact messages
- **Live contact form** — visitor messages are saved to the database
- **Visitor counter** — live view count stored in the database
- **Zero dependencies** — pure Node.js standard library + vanilla HTML/CSS/JS
- **Easy to deploy** — runs anywhere Node.js 22.5+ is available (Render, Railway, Fly.io, VPS)

## 🧱 Tech Stack

| Layer      | Technology |
|------------|------------|
| Backend    | Node.js (built-in `http`, `node:sqlite`, `crypto`, `fs`) |
| Database   | SQLite (WAL mode) |
| Frontend   | Vanilla HTML, CSS, JavaScript |
| Styling    | Custom CSS (CSS variables, gradients, responsive grid) |
| Fonts      | Google Fonts (Outfit, Plus Jakarta Sans) |

## 📁 Project Structure

```text
salman-khan-portfolio/
├── public/
│   ├── assets/
│   │   └── photo.jpeg        # profile photo
│   ├── index.html            # portfolio page
│   ├── styles.css            # styles (light/dark themes)
│   ├── app.js                # frontend logic (fetches from API)
│   ├── admin.html            # admin panel
│   └── admin.js              # admin panel logic
├── data/                     # SQLite database (auto-created, git-ignored)
├── db.js                     # database schema, seed data, queries
├── server.js                 # HTTP server + REST API
├── render.yaml               # Render deployment config
├── .env.example              # environment variable template
├── package.json
└── README.md
```

## 🗄️ Database Schema

The app auto-creates and seeds a SQLite database at `data/portfolio.db` on first run.

| Table        | Purpose |
|--------------|---------|
| `profile`    | Name, title, tagline, about, location, phone, email, photo |
| `experience` | Work history (role, org, period) |
| `education`  | Qualifications (degree, institute, period, score) |
| `skills`     | Skills grouped by category |
| `languages`  | Spoken languages and levels |
| `messages`   | Contact form submissions (name, email, message, timestamp) |
| `stats`      | Counters (e.g. page views) |

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) **v22.5.0 or newer** (uses the built-in `node:sqlite` module)

### Run locally

```bash
# 1. Clone the repository
git clone https://github.com/1292120sk-bit/salman-khan-portfolio.git
cd salman-khan-portfolio

# 2. (Optional) configure environment
cp .env.example .env
# edit .env and set a strong ADMIN_PASSWORD

# 3. Start the server
npm start
```

Open:
- Portfolio: **http://localhost:3000**
- Admin panel: **http://localhost:3000/admin.html**

> Default admin password is `salman123` for local use. **Change it before deploying publicly** by setting the `ADMIN_PASSWORD` environment variable.

## 🔐 Environment Variables

| Variable         | Default      | Description |
|------------------|--------------|-------------|
| `PORT`           | `3000`       | Port the server listens on |
| `HOST`           | `0.0.0.0`    | Host/interface to bind |
| `ADMIN_PASSWORD` | `salman123`  | Password for the admin panel (**change in production**) |
| `DATA_DIR`       | `./data`     | Directory where `portfolio.db` is stored |

## 🌐 Deploy (make it publicly live 24/7)

### Option A — Render (recommended, free tier + persistent disk)
1. Push this repo to GitHub (already done if you're reading this there).
2. Go to [render.com](https://render.com) → **New → Web Service** → connect this repo.
3. Settings: **Runtime** = Node, **Build Command** = *(empty)*, **Start Command** = `node server.js`.
4. Add a **Disk**: name `portfolio-data`, mount path `/app/data`, size `1 GB` (keeps the SQLite DB across deploys).
5. Add environment variable: `ADMIN_PASSWORD` = your strong password.
6. Deploy — you'll get a public `https://<name>.onrender.com` URL.

> `render.yaml` is included for this setup.

### Option B — Railway / Fly.io / any VPS
Run `node server.js` with `PORT` and `ADMIN_PASSWORD` set, and make sure the `data/` directory is on persistent storage.

### Option C — Quick temporary public link (from your PC)
```bash
npx cloudflared tunnel --url http://localhost:3000
```
Prints a temporary public `https://*.trycloudflare.com` URL (works while your PC and the command are running).

## 🔌 API (overview)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET    | `/api/portfolio` | Public | Full portfolio data (profile, experience, education, skills, languages, views) |
| POST   | `/api/views` | Public | Increment visitor counter |
| POST   | `/api/contact` | Public | Submit a contact message |
| POST   | `/api/admin/login` | Public | Admin login (sets session cookie) |
| POST   | `/api/admin/logout` | Admin | Logout |
| GET    | `/api/admin/data` | Admin | Portfolio data + messages |
| PUT    | `/api/admin/profile` | Admin | Update profile |
| POST/PUT/DELETE | `/api/admin/:section[/:id]` | Admin | Manage experience/education/skills/languages |
| DELETE | `/api/admin/messages/:id` | Admin | Delete a message |

## ✏️ Customization
- Replace `public/assets/photo.jpeg` with your photo (or remove it to show the gradient avatar).
- Edit colors/fonts in `public/styles.css` (`:root` variables).
- Update content from the **Admin Panel** — no code changes needed.
- Seed/default data lives in `db.js`.

## 👤 Author

**Salman Khan**  
Project Associate · IT & Office Administration  
📍 Charsadda, KPK, Pakistan  
✉️ [sk6319622@gmail.com](mailto:sk6319622@gmail.com) · 📞 +92 303 91990456

## 📄 License

This project is licensed under the [MIT License](./LICENSE).
