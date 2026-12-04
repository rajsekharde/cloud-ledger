# CloudLedger

An online expense tracker and ledger built and deployed using Cloudflare workers and GitHub actions

## Features

- personal expense tracking
- maintaining a ledger with another user. where both can view/update it
- upi based payments:
    - browser uses a deep link like upi://pay to open a upi app on the phone with amount set
    - on PCs, the recipient's upi qr code is displayed
- on git push, a github actions workflow tests the app and deploys it to cloudflare workers
- jwt-based authentication
- user role based authorization


## Tech stack

- JavaScript: backend API logic
- Cloudflare workers: serverless API
- Cloudflare D1: relational cloud database
- GitHub Actions: automated testing & deployment

## Run & Deploy

Requirements:
- node: version 22+
- npm: version 12+
- git

Clone the repository:
```bash
git clone https://github.com/rajsekharde/cloud-ledger
cd cloud-ledger
```

Apply the schema to SQLite database:
```bash
# Local
npx wrangler d1 execute cloud-ledger-db --local --file=./schema.sql

# Remote
npx wrangler d1 execute cloud-ledger-db --remote --file=./schema.sql
```

Run the worker server locally:
```bash
npx wrangler dev
```

Test the app on:
```bash
http://localhost:8787
```

Deploy the worker:
```bash
npx wrangler deploy
```