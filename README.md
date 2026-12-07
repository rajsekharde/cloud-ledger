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
- register: POST /users/register
    - request body: {name, email, password}
    - response body: {user_id}
- get all users: GET /users
    - response body: {users: [{id, name, email, upi_id, created_at}]}
- get user by id: GET /users/:id
    - response body: {user_id, name, email, upi_id, created_at}
- user log in: POST /users/login
    - request body: {email, password}
    - response body: {status, user: {id, name, email, upi_id, created_at}, access_token}
- verify jwt and get user: GET /auth/me
    - request header: Authorization: Bearer jwt
    - response body: {user: {id, name, email, upi_id, created_at}}

expenses:
- create an expense list: POST /expense-lists
    - request body: {user_id, title}
    - response body: {expense_list_id, title, created_at}
- get all expense lists: GET /expense-lists (filter by user_id using query ?user_id=)
    - response body: {expense_lists: [{id, user_id, title, created_at, updated_at}]}
- update an expense list: PATCH /expense-lists
    - request body: {id, title}
    - response body: {expense_list_id, new_title, created_at, updated_at}
- create an expense: POST /expenses
    - request body: {list_id, title, amount} (amount: real)
    - response body: {item_id, expenese_list_id, title, amount, type, created_at}
- create a payment: POST /expenses/payments
    - request body: {list_id, title, amount} (amount: real)
    - response body: {item_id, expenese_list_id, title, amount, type, created_at}
- update an expense/payment: PATCH /expense-list-items
    - request body: {id, title, amount}
    - response body: {item_id, expense_list_id, new_title, new_amount, created_at, updated_at}
- get all items for an expense list: GET /expense-lists/:id/items
    - response body: {expense_list_items: [{id, list_id, title, amount, type, created_at, updated_at}]}
- get amounts for an expense list: GET /expense-lists/:id/amounts
    - response body: {expense_list_id, title, total_expenses, total_payments, remaining_balance}
- delete an expense list: DELETE /expense-lists/:id
    - response body: {deleted: true, id}
- delete an expense list item: DELETE /expenses/:id
    - response body: {deleted: true, item: {id, list_id, amount, type, created_at}}


## Pending Tasks

- Add payments to expense list
- Ledgers