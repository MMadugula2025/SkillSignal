"""Fetch internship postings from public job boards into public/jobs.json."""
import json
import re
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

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


def categorize(title):
    matches = [name for name, pattern in CATEGORIES.items() if re.search(pattern, title, re.I)]
    return matches or [OTHER]


def parse(source, payload):
    """Turn one board's response into (id, title, location, url) tuples."""
    if source == "greenhouse":
        return [(j["id"], j["title"], (j.get("location") or {}).get("name"), j["absolute_url"])
                for j in payload["jobs"]]
    if source == "lever":
        return [(j["id"], j["text"], (j.get("categories") or {}).get("location"), j["hostedUrl"])
                for j in payload]
    if source == "ashby":
        return [(j.get("id") or j["jobUrl"], j["title"], j.get("location"), j["jobUrl"])
                for j in payload["jobs"] if j.get("isListed", True)]
    raise ValueError(f"Unknown source: {source}")


def fetch(company):
    url = URLS[company["source"]].format(company["board"])
    request = urllib.request.Request(url, headers={"User-Agent": "SkillSignal student project"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return parse(company["source"], json.load(response))


def build(companies, previous, fetcher, now):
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
        for job_id, title, location, url in postings:
            if not INTERN.search(title):
                continue
            key = f'{company["source"]}:{company["board"]}:{job_id}'
            if key in old_jobs:
                first_seen = old_jobs[key]["firstSeen"]
            else:
                # On a company's first check we can't know what is new.
                first_seen = now if name in seen_companies else None
            jobs.append({"id": key, "company": name, "title": title,
                         "location": location or "Not listed", "url": url,
                         "categories": categorize(title), "firstSeen": first_seen})
            interns += 1
        seen_companies.add(name)
        print(f"OK     {name}: {len(postings)} postings, {interns} internships")
    jobs.sort(key=lambda j: (j["firstSeen"] or "", j["company"], j["title"]), reverse=True)
    return {"checkedAt": now, "failed": failed, "interests": [*CATEGORIES, OTHER],
            "companiesSeen": sorted(seen_companies), "jobs": jobs}


def main():
    companies = json.loads((ROOT / "scripts" / "companies.json").read_text())
    previous = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
    now = datetime.now(timezone.utc).isoformat()
    result = build(companies, previous, fetch, now)
    if len(result["failed"]) == len(companies):
        raise SystemExit("Every request failed. jobs.json was not changed.")
    OUTPUT.write_text(json.dumps(result, indent=2))
    print(f'Saved {len(result["jobs"])} internships to {OUTPUT}')


if __name__ == "__main__":
    main()
