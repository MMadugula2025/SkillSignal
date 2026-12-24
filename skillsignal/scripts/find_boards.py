"""Look for each company in candidates.txt on Greenhouse, Lever and Ashby.

    python3 scripts/find_boards.py          # only shows what it finds
    python3 scripts/find_boards.py --add    # also adds them to companies.json
"""
import json
import sys
import time
import urllib.error

from fetch_jobs import INTERN, ROOT, URLS, fetch

COMPANIES = ROOT / "scripts" / "companies.json"
CANDIDATES = ROOT / "scripts" / "candidates.txt"


def find(name):
    board = "".join(ch for ch in name.lower() if ch.isalnum())
    for source in URLS:
        company = {"name": name, "source": source, "board": board}
        try:
            postings = fetch(company)
        except urllib.error.HTTPError as error:
            if error.code != 404:
                print(f"  {name}: {source} returned {error.code}")
            continue
        except Exception as error:
            print(f"  {name}: {source} failed ({error})")
            continue
        finally:
            time.sleep(0.3)  # be polite to the job boards
        if postings:
            return company, postings
    return None, []


def main():
    companies = json.loads(COMPANIES.read_text())
    have = {c["name"].lower() for c in companies}
    found = []
    for name in CANDIDATES.read_text().splitlines():
        name = name.strip()
        if not name or name.lower() in have:
            continue
        company, postings = find(name)
        if not company:
            print(f"--     {name}: not found")
            continue
        titles = [p[1] for p in postings if INTERN.search(p[1])]
        print(f'FOUND  {name} ({company["source"]}): {len(titles)} internships')
        for title in titles[:3]:
            print(f"         {title}")
        found.append(company)
    if "--add" in sys.argv:
        COMPANIES.write_text(json.dumps(companies + found, indent=2))
        print(f"Added {len(found)} companies to companies.json")
    else:
        print(f"Found {len(found)}. Nothing changed. Run again with --add to save them.")


if __name__ == "__main__":
    main()
