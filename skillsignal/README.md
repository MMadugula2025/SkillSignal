# SkillSignal, draft 1

Pick your interests and see matching internships. No accounts yet.

## Run it
Needs Node 20.9 or newer and Python 3.

    npm install
    npm run jobs      # downloads postings into public/jobs.json
    npm run dev       # open http://localhost:3000

Run `npm run jobs` again to refresh the list, then reload the page.

## Test the job script
    cd scripts && python3 -m unittest

## Add companies
Edit `scripts/companies.json`. `source` is greenhouse, lever or ashby, and `board`
is the company's name in its careers page address.

## If every request fails on a Mac with a certificate error
If you installed Python from python.org, run "Install Certificates.command"
from the Python folder in Applications.
