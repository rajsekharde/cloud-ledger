# CloudLedger

An online expense tracker and ledger built and deployed using Cloudflare workers, Cloudflare D1 database and GitHub actions

Live deployment: https://cloud-ledger.rajsekharde.com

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
make db-schema-local

# Remote
make db-schema-remote
```

Run the worker server locally:
```bash
make dev
```

Test the app on:
```bash
http://localhost:8787
```

Deploy the worker:
```bash
make deploy
```

## REST API Endpoints

user:
- register: POST /users/register {name, email, password}
- get all users: GET /users

expenses:
- create an expense list: POST /expense-lists {user_id, title}
- get all expense lists: GET /expense-lists (filter by user_id using query ?user_id=)
- update an expense list: PATCH /expense-lists {id, title}
- create an expense: POST /expenses {list_id, title, amount} (amount: real)
- create a payment: POST /expenses/payments {list_id, title, amount}
- update an expense/payment: PATCH /expense-list-items {id, title, amount}
- get all items for an expense list: GET /expense-lists/:id/items
- get amounts for an expense list: GET /expense-lists/:id/amounts
- delete an expense list item: DELETE /expense-list-items/:id