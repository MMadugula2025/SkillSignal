"""Fetch internship postings from public job boards into public/jobs.json."""
import html
import json
import re
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

from descriptions import fill_skills

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "public" / "jobs.json"

URLS = {
    "greenhouse": "https://boards-api.greenhouse.io/v1/boards/{}/jobs",
    "lever": "https://api.lever.co/v0/postings/{}?mode=json",
    "ashby": "https://api.ashbyhq.com/posting-api/job-board/{}",
}

# \b keeps "Internal" and "International" from counting as internships.
INTERN = re.compile(r"\b(interns?|internships?|co-?op|summer analyst)\b", re.I)

# Matched against the job title. Edit these as you find misses.
CATEGORIES = {
    "Software engineering": r"software|\bswe\b|developer|back.?end|front.?end|mobile|\bios\b|android",
    "Full stack": r"full.?stack|web developer",
    "Data analytics": r"data analy|analytics|business intelligence",
    "Data science": r"data scien|statistic|quantitative",
    "Data engineering": r"data engineer|data platform|data infrastructure",
    "AI / ML": r"machine learning|\bml\b|\bai\b|artificial intelligence|deep learning",
    "Product management": r"product manag|\bapm\b|product intern|product operations",
    "Marketing": r"marketing|\bbrand\b|social media|\bseo\b|\bgrowth\b|content",
    "Sales and business development": r"\bsales\b|business development|account (executive|manag)|partnerships",
    "Finance and accounting": r"financ|account(ing|ant)|investment|treasury|\btax\b|\baudit|summer analyst",
    "Design": r"designer|(product|graphic|visual|ux|ui|interaction) design|\bux\b|user research",
    "Operations and supply chain": r"operations|supply chain|logistics|procurement",
    "People and recruiting": r"human resources|recruit|talent|\bpeople\b|\bhr\b",
    "Legal and policy": r"legal|\blaw\b|compliance|policy|regulatory",
    "Communications": r"communications|public relations|journalis|editorial|writer",
}
OTHER = "Other"

# A community list on GitHub (SimplifyJobs, with Pitt CSC). Mostly tech internships.
LIST_URL = ("https://raw.githubusercontent.com/SimplifyJobs/Summer2027-Internships/"
            "dev/.github/scripts/listings.json")
LIST_NAME = "SimplifyJobs list"
# A word in the list's category, and the field it becomes here.
LIST_CATEGORIES = {
    "software": "Software engineering",
    "product": "Product management",
    "data": "AI, ML and data",
    "quant": "Quantitative finance",
    "hardware": "Hardware engineering",
}


def categorize(title):
    matches = [name for name, pattern in CATEGORIES.items() if re.search(pattern, title, re.I)]
    return matches or [OTHER]


# The same skill list the website uses to read resumes.
SKILLS = json.loads((ROOT / "lib" / "skills.json").read_text())


def plain_text(value):
    """Turn a description with web formatting into ordinary text."""
    return re.sub(r"<[^>]+>", " ", html.unescape(value or ""))


def find_skills(text):
    return [name for name, pattern, *flags in SKILLS
            if re.search(pattern, text, 0 if "cs" in flags else re.I)]


def lever_text(j):
    parts = [j.get("descriptionPlain"), j.get("additionalPlain")]
    parts += [plain_text(item.get("content")) for item in j.get("lists") or []]
    return " ".join(p for p in parts if p)


def from_millis(value):
    return datetime.fromtimestamp(value / 1000, timezone.utc).isoformat() if value else None


def parse(source, payload):
    """Turn one board's response into (id, title, location, url, posted, description) tuples."""
    if source == "greenhouse":
        return [(j["id"], j["title"], (j.get("location") or {}).get("name"), j["absolute_url"], j.get("first_published"),
                 plain_text(j.get("content")))
                for j in payload["jobs"]]
    if source == "lever":
        return [(j["id"], j["text"], (j.get("categories") or {}).get("location"), j["hostedUrl"], from_millis(j.get("createdAt")),
                 lever_text(j))
                for j in payload]
    if source == "ashby":
        return [(j.get("id") or j["jobUrl"], j["title"], j.get("location"), j["jobUrl"], j.get("publishedAt"),
                 j.get("descriptionPlain") or plain_text(j.get("descriptionHtml")))
                for j in payload["jobs"] if j.get("isListed", True)]
    raise ValueError(f"Unknown source: {source}")


def fetch(company):
    url = URLS[company["source"]].format(company["board"])
    if company["source"] == "greenhouse":
        url += "?content=true"  # include descriptions
    request = urllib.request.Request(url, headers={"User-Agent": "SkillSignal student project"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return parse(company["source"], json.load(response))


def greenhouse_date(company, job_id):
    """Greenhouse documents the first posting date on the single-job address only."""
    if company["source"] != "greenhouse":
        return None
    url = URLS["greenhouse"].format(company["board"]) + f"/{job_id}"
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            return json.load(response).get("first_published")
    except Exception:
        return None


def build(companies, previous, fetcher, now, lookup=None):
    old_jobs = {j["id"]: j for j in previous.get("jobs", [])}
    seen_companies = set(previous.get("companiesSeen", []))
    jobs, failed = [], []
    for company in companies:
        name = company["name"]
        try:
            postings = fetcher(company)
        except Exception as error:
            # A failed request is not a closed job: keep what we had.
            print(f"FAILED {name}: {error}")
            failed.append(name)
            jobs += [j for j in old_jobs.values() if j["company"] == name]
            continue
        interns = 0
        for job_id, title, location, url, *extra in postings:
            if not INTERN.search(title):
                continue
            key = f'{company["source"]}:{company["board"]}:{job_id}'
            if key in old_jobs:
                first_seen = old_jobs[key]["firstSeen"]
            else:
                # On a company's first check we can't know what is new.
                first_seen = now if name in seen_companies else None
            posted = (extra[0] if extra else None) or old_jobs.get(key, {}).get("posted")
            if not posted and lookup:
                posted = lookup(company, job_id)
            jobs.append({"id": key, "company": name, "title": title,
                         "location": location or "Not listed", "url": url,
                         "categories": categorize(title), "firstSeen": first_seen, "posted": posted})
            if len(extra) > 1 and extra[1]:
                jobs[-1]["skills"] = find_skills(extra[1])
            interns += 1
        seen_companies.add(name)
        print(f"OK     {name}: {len(postings)} postings, {interns} internships")
    jobs.sort(key=lambda j: (j["firstSeen"] or "", j["company"], j["title"]), reverse=True)
    return {"checkedAt": now, "failed": failed, "interests": [*CATEGORIES, OTHER],
            "companiesSeen": sorted(seen_companies), "jobs": jobs}


def fetch_list():
    request = urllib.request.Request(LIST_URL, headers={"User-Agent": "SkillSignal student project"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return json.load(response)


def same_link(url):
    """The same posting can be linked in slightly different ways."""
    url = url.split("?")[0].rstrip("/").removesuffix("/apply")
    return url.replace("//boards.greenhouse.io", "//job-boards.greenhouse.io").lower()


def list_categories(item, title):
    theirs = (item.get("category") or "").lower()
    found = [name for word, name in LIST_CATEGORIES.items() if word in theirs]
    ours = [name for name in categorize(title) if name != OTHER]
    return list(dict.fromkeys(found + ours)) or [OTHER]


def add_list(result, previous, items, now):
    """Add the open jobs from the list that the company boards did not already give us."""
    old = {j["id"]: j for j in previous.get("jobs", []) if j["id"].startswith("simplify:")}
    jobs = [j for j in result["jobs"] if not j["id"].startswith("simplify:")]
    links = {same_link(j["url"]) for j in jobs}
    titles = {(j["company"].lower(), j["title"].lower()) for j in jobs}
    seen_before = LIST_NAME in result["companiesSeen"]
    if items is None:  # the list could not be read, so keep what we had
        jobs += old.values()
        result["failed"].append(LIST_NAME)
    else:
        added = 0
        for item in items:
            if not (item.get("active") and item.get("is_visible")):
                continue
            title, url, company = item["title"], item["url"], item["company_name"]
            if same_link(url) in links or (company.lower(), title.lower()) in titles:
                continue
            links.add(same_link(url))
            key = f'simplify:{item["id"]}'
            posted = item.get("date_posted")
            jobs.append({
                "id": key, "company": company, "title": title,
                "location": "; ".join(item.get("locations") or []) or "Not listed",
                "url": url, "categories": list_categories(item, title),
                "firstSeen": old[key]["firstSeen"] if key in old else (now if seen_before else None),
                "posted": datetime.fromtimestamp(posted, timezone.utc).isoformat() if posted else None,
            })
            added += 1
        print(f"OK     {LIST_NAME}: {added} more internships")
        result["companiesSeen"] = sorted({*result["companiesSeen"], LIST_NAME})
    jobs.sort(key=lambda j: (j["posted"] or "", j["company"], j["title"]), reverse=True)
    result["jobs"] = jobs
    result["interests"] = list(dict.fromkeys([*CATEGORIES, *LIST_CATEGORIES.values(), OTHER]))
    return result


def run_once():
    companies = json.loads((ROOT / "scripts" / "companies.json").read_text())
    previous = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
    now = datetime.now(timezone.utc).isoformat()
    result = build(companies, previous, fetch, now, greenhouse_date)
    try:
        items = fetch_list()
    except Exception as error:
        print(f"FAILED {LIST_NAME}: {error}")
        items = None
    if items is None and len(result["failed"]) == len(companies):
        raise SystemExit("Every request failed. jobs.json was not changed.")
    add_list(result, previous, items, now)
    fill_skills(result, find_skills, lambda: write(result))
    print(f'Saved {len(result["jobs"])} internships to {OUTPUT}')


def write(result):
    # Write a temporary file first so the page never reads a half-written one.
    temporary = OUTPUT.with_suffix(".tmp")
    temporary.write_text(json.dumps(result, indent=2))
    temporary.replace(OUTPUT)


def main():
    if "--every" not in sys.argv:
        run_once()
        return
    minutes = int(sys.argv[sys.argv.index("--every") + 1])
    while True:
        try:
            run_once()
        except (Exception, SystemExit) as error:
            print(error)
        print(f"Next check in {minutes} minutes. Press Ctrl+C to stop.")
        time.sleep(minutes * 60)


if __name__ == "__main__":
    main()
