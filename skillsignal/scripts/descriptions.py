"""Read the descriptions of SimplifyJobs postings, so they can show skills too.

Each posting is opened once. What was found is kept in scripts/skills_cache.json.
"""
import json
import re
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

CACHE = Path(__file__).resolve().parent / "skills_cache.json"
MAX_TRIES = 3
PER_FIELD = 30  # only the newest jobs in each field are read, to keep it quick


def read_url(url):
    request = urllib.request.Request(url, headers={
        "User-Agent": "SkillSignal student project", "Accept": "application/json, text/html"})
    with urllib.request.urlopen(request, timeout=15) as response:
        return response.read(3_000_000).decode("utf-8", "replace")


def from_page(page):
    """Most job pages carry a hidden JobPosting block made for search engines."""
    for block in re.findall(r"<script[^>]*application/ld\+json[^>]*>(.*?)</script>", page, re.S | re.I):
        try:
            data = json.loads(block)
        except ValueError:
            continue
        for item in data if isinstance(data, list) else [data]:
            if isinstance(item, dict) and item.get("@type") == "JobPosting":
                return item.get("description") or ""
    return ""


def description(url, read=read_url):
    parts = urlsplit(url)
    host, path = parts.netloc.lower(), [p for p in parts.path.split("/") if p]
    if parts.scheme != "https":
        return ""
    if host.endswith("greenhouse.io") and len(path) >= 3 and path[-2] == "jobs":
        api = f"https://boards-api.greenhouse.io/v1/boards/{path[-3]}/jobs/{path[-1]}"
        return json.loads(read(api)).get("content") or ""
    if host == "jobs.lever.co" and len(path) >= 2:
        j = json.loads(read(f"https://api.lever.co/v0/postings/{path[0]}/{path[1]}"))
        lists = [item.get("content") for item in j.get("lists") or []]
        return " ".join(p for p in [j.get("descriptionPlain"), j.get("additionalPlain"), *lists] if p)
    if host.endswith(".myworkdayjobs.com") and "job" in path:
        # The same data the Workday page itself loads.
        start = path.index("job")
        if start:
            tenant, site = host.split(".")[0], path[start - 1]
            api = f"https://{host}/wday/cxs/{tenant}/{site}/{'/'.join(path[start:])}"
            return json.loads(read(api)).get("jobPostingInfo", {}).get("jobDescription") or ""
    return from_page(read(url))


def look_up(url, find, read=read_url):
    """Return the skills, or None if it could not be read this time."""
    try:
        text = description(url, read)
    except urllib.error.HTTPError as error:
        return None if error.code not in (404, 410) else []
    except Exception:
        return None
    return find(text) if text else None


def fill_skills(result, find, save, read=read_url, batch=100):
    """Give list jobs their skills, newest first, saving as it goes."""
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    waiting = []
    counted = {}  # how many newer jobs each field already has
    for job in result["jobs"]:
        if not job["id"].startswith("simplify:"):
            continue
        newest = False
        for field in job.get("categories") or ["Other"]:
            counted[field] = counted.get(field, 0) + 1
            newest = newest or counted[field] <= PER_FIELD
        known = cache.get(job["url"])
        if isinstance(known, list):
            job["skills"] = known
        elif newest and (known or 0) < MAX_TRIES:
            waiting.append(job)
    save()
    if not waiting:
        return
    print(f"Reading {len(waiting)} job descriptions. These are the newest in each field.")
    read_ok = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        for start in range(0, len(waiting), batch):
            group = waiting[start:start + batch]
            for job, skills in zip(group, pool.map(lambda j: look_up(j["url"], find, read), group)):
                if skills is None:
                    cache[job["url"]] = (cache.get(job["url"]) or 0) + 1
                else:
                    cache[job["url"]] = job["skills"] = skills
                    read_ok += 1
            CACHE.write_text(json.dumps(cache))
            save()
            print(f"  {start + len(group)} of {len(waiting)} checked, {read_ok} read")
