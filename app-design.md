# App design

## App Operations

User
- user registration/login/logout

Expenses
- create/modify/delete an expense list
- add/modify/delete an expense to/from a list
- view all expense lists for a user
- view all expenses for a list
- view total amount
- pay-off an amount in a list and update total amount

Ledger
- create/modify/delete a ledger
- add/modify/delete a transaction to/from a ledger
- view all ledgers for a user
- view all transactions for a ledger
- view total amount
- make a payment to a ledger and update amount


## Database Schema:

users
- id
- name
- email
- password_hash
- upi_id
- created_at

expense_lists
- id
- user_id
- title
- created_at
- updated_at

expense_list_items
- id
- list_id
- title
- amount
- type: expense/payment
- created_at
- updated_at

ledgers
- id
- title
- creator_id
- debtor_id
- created_at
- updated_at

ledger_items
- id
- ledger_id
- title
- amount
- type: expense/payment
- payment_status: NIL/PENDING/PAID/CONFIRMED
- created_at
- updated_at