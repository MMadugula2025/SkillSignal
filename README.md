# SkillSignal

![Version](https://img.shields.io/badge/version-1.1.0-2563EB?style=for-the-badge)

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

SkillSignal is an internship finder. It gathers internship postings from public sources into one list, lets you filter them by field and location, and shows which of your resume skills each posting mentions.

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [The job collector](#the-job-collector)
- [Skill matching](#skill-matching)
- [Accounts, data and privacy](#accounts-data-and-privacy)
- [Running it on your computer](#running-it-on-your-computer)
- [Deployment](#deployment)
- [Versions](#versions)
- [Things to know](#things-to-know)

## Features

### Public pages
- **Home page** with an animated network background and a **Get started** button that opens the log in page.
- **How it works page** with:
  - three steps: collect, narrow and apply
  - a moving diagram of where matches come from
  - current totals of internships, companies and the biggest fields
  - a "try the skill match" demo on an example posting
  - an interactive diagram of skills that often go with different fields
  - a summary of what you can do with an account

### Accounts
- Sign up with full name, email and password, with email confirmation.
- Passwords need at least 8 characters, with a lowercase letter, an uppercase letter and a number.
- Log in, log out, forgot password and password reset.

### Job list
- Choose fields from a dropdown, or type a job and pick a matching field or job-title search.
- Pick more than one field. Each choice appears as a button you can remove.
- Filter by one or more locations. Postings that list several cities are split, so each city can be searched.
- Your chosen fields and locations are saved to your account.
- Each job shows its title, company, location and date, with a link to the original posting.
- Jobs are sorted newest first, 25 to a page.
- A **New** tag marks jobs first seen in the last 24 hours.
- A bar chart counts your matches by field.
- The page shows when the list was last checked and re-reads it every 30 seconds.

### Favorites
- Press the heart on any job to save it.
- The **Favorites** page lists your saved jobs. A saved job stays there even if the posting closes.

### Resume and skills
- Upload a resume as a PDF, or paste its text.
- Skills found in the resume appear as buttons that you can remove.
- Add a missing skill by typing to search the list, or by choosing from a dropdown.
- The profile page remembers the name of your last uploaded file.
- Each job shows **Your skills mentioned** and **Also mentions**, or **No skill info for this posting**.

### Profile
- **About you:** first name, last name and email.
- **School:** university, major, graduation month and year.
- **Account:** date joined, change password, log out and delete account.
- Deleting an account asks you to type `DELETE`, then removes the account, profile, skills and favorites.

### Design
- A dark blue theme that works on computers and phones.
- Animations such as counting numbers, growing bars, lifting cards and jobs sliding in.
- Animations turn off when your device asks for reduced motion.
- The footer of the job list, Favorites, Profile and How it works pages shows the version number.

## How it works

```mermaid
flowchart LR
    A[Company job boards<br/>Greenhouse, Lever, Ashby] --> C[Collector<br/>Python]
    B[SimplifyJobs list] --> C
    C --> J[public/jobs.json]
    J --> W[Website<br/>Next.js on Vercel]
    R[Your resume] -->|read in your browser| S[Skill names you save]
    S --> D[(Supabase)]
    D <--> W
```

1. The collector reads internship postings and writes them to `public/jobs.json`.
2. The website loads that file and filters it in your browser.
3. Accounts, choices, skills and favorites are stored in Supabase.

## Tech stack

| Part | Tool |
|---|---|
| Website | Next.js (App Router), React, TypeScript, plain CSS |
| Accounts and database | Supabase (Auth and Postgres with Row Level Security) |
| Reading PDFs | pdf.js (`pdfjs-dist`), running in the browser |
| Job collector | Python 3, standard library only |
| Hosting | Vercel |
| Scheduled updates | GitHub Actions |

## Project structure

```
SkillSignal/
├── .github/workflows/update-jobs.yml   scheduled job updates
├── README.md
└── skillsignal/
    ├── app/
    │   ├── page.tsx                    home page
    │   ├── how-it-works/               How it works page and its totals
    │   ├── dashboard/                  job list
    │   ├── favorites/                  saved jobs
    │   ├── profile/                    profile page
    │   ├── login/  signup/             log in and sign up
    │   ├── forgot-password/  update-password/
    │   ├── auth/callback/              handles email links
    │   ├── components/                 shared pieces (navigation, footer, job card, resume skills)
    │   └── globals.css                 colors, layout and animation
    ├── lib/
    │   ├── skills.json                 the skill list
    │   └── supabase/                   database connection
    ├── public/jobs.json                the collected jobs
    ├── scripts/                        the job collector and its helpers
    ├── supabase/schema.sql             database setup
    ├── package.json                    packages and version number
    ├── proxy.ts                        decides which pages need a log in
    └── next.config.mjs
```

## The job collector

`scripts/fetch_jobs.py` does the collecting.

**Sources**
- Public job boards on Greenhouse, Lever and Ashby, for the companies in `scripts/companies.json`.
- The [SimplifyJobs Summer 2027 internship list](https://github.com/SimplifyJobs/Summer2027-Internships).

**What it does**
- Keeps titles that mention intern, internship, co-op or summer analyst.
- Sorts each job into fields using words in the title, plus the category from the SimplifyJobs list.
- Skips a list job that a company board already provided.
- Keeps the previous jobs for a source that cannot be reached.
- Reads job descriptions to find skills. For list jobs, it opens only the newest 30 in each field and remembers the results in `scripts/skills_cache.json`.

**Dates**
- Company board jobs use the date the job board provides.
- List jobs use the date they were added to the list, which can be later than the company's own posting date.

**Helper scripts**

| Script | What it does |
|---|---|
| `scripts/find_boards.py` | Looks up job boards for the names in `candidates.txt` |
| `scripts/discover_boards.py` | Finds company boards from links in the SimplifyJobs list |
| `scripts/descriptions.py` | Reads descriptions for list jobs |
| `scripts/test_fetch_jobs.py` | Tests for the collector |

## Skill matching

- `lib/skills.json` holds one list of skills and the word patterns for each.
- The website uses it to read resumes, and the collector uses it to read postings.
- Matching looks for words. It does not judge skill level or decide whether you qualify.

## Accounts, data and privacy

**Stored in Supabase**

| Table | Contents |
|---|---|
| `auth.users` | Email and hashed password, managed by Supabase |
| `profiles` | Name, school details, chosen fields and locations, skills, last resume file name |
| `favorites` | Saved jobs |

**Protections**
- Row Level Security lets each signed-in user reach only their own data.
- The resume is read in your browser. The file is never uploaded or stored.
- The website uses only Supabase's publishable key. No secret key is in the code.
- Job pages require a log in. The How it works page shows only totals.
- Account deletion uses a database function that can delete only the person who is signed in.

## Running it on your computer

**You need:** Node.js 20.9 or newer, Python 3 and a Supabase project.

1. Clone the repository and go into the app folder:
   ```bash
   git clone https://github.com/MMadugula2025/SkillSignal.git
   cd SkillSignal/skillsignal
   ```
2. Install the packages:
   ```bash
   npm install
   ```
3. In Supabase, open the SQL Editor and run `supabase/schema.sql`.
4. Create a file named `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
5. In Supabase under **Authentication → URL Configuration**, add `http://localhost:3000/**` to the redirect URLs.
6. Collect jobs:
   ```bash
   python3 scripts/fetch_jobs.py
   ```
   To keep collecting every 60 minutes, add `--every 60`.
7. Start the website:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.

**Run the tests:**
```bash
python3 scripts/test_fetch_jobs.py
```

**Certificate error on a Mac:** if every request fails and Python came from python.org, run "Install Certificates.command" from the Python folder in Applications.

## Deployment

- **Vercel** builds the site from this repository, with the Root Directory set to `skillsignal` and the two environment variables above.
- **GitHub Actions** runs the collector every 6 hours, or when you press **Run workflow**. If the list changed, it commits it, and Vercel rebuilds the site.
- **Supabase** needs the Vercel address as its Site URL and in its redirect URLs.

## Versions

Versions follow [semantic versioning](https://semver.org) and are marked with Git tags.

| Version | Changes |
|---|---|
| 1.1.0 | Version number shown on the website |
| 1.0.0 | First deployed version |

## Things to know

- Some postings have no skill information, because their sites cannot be read or their description was not opened.
- A posting can close or change after it was collected. Confirm details on the original posting.
- Scheduled updates can start late when GitHub is busy.
- Supabase's built-in email service sends very few messages, and only to members of the Supabase project team. Sign-up and password reset emails for other people need a custom email (SMTP) service.
