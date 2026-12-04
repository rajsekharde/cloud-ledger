DB_NAME := cloud-ledger-db

.PHONY: dev deploy db-schema-local db-clear-local

dev:
	npx wrangler dev

deploy:
	npx wrangler deploy

db-schema-local:
	npx wrangler d1 execute $(DB_NAME) --local --file=./schema.sql

db-schema-remote:
	npx wrangler d1 execute $(DB_NAME) --remote --file=./schema.sql

db-clear-local:
	npx wrangler d1 execute $(DB_NAME) --remote --command="DELETE FROM ledger_items; DELETE FROM ledgers; DELETE FROM expense_list_items; DELETE FROM expense_lists; DELETE FROM users; DELETE FROM sqlite_sequence;"

db-get-users:
	npx wrangler d1 execute cloud-ledger-db --local --command="SELECT * FROM users;"