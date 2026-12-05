/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

import { jsonResponse, parsePositiveId } from "./handlers/utils";
import { runningStatus } from "./handlers/app";
import { createUser, getUsers } from "./handlers/user";
import { createExpenseList, getExpenseAmounts, getExpenseLists, updateExpenseList } from "./handlers/expense-list";
import { createExpense } from "./handlers/expense-list-item";

export default {
	async fetch(request, env, ctx) {
		const url = new URL(request.url);

		// Dynamic route: /expense-lists/:id/amounts
		const expenseListSummaryMatch = url.pathname.match(/^\/expense-lists\/([^/]+)\/amounts$/);
		if (expenseListSummaryMatch) {
			const listId = parsePositiveId(expenseListSummaryMatch[1]);
			if (!listId) {
				return jsonResponse({ error: "Path parameter 'id' must be a positive integer" }, 400);
			}

			if (request.method === "GET") {
				return getExpenseAmounts(env, listId);
			}
			return jsonResponse({ error: "Method not allowed" }, 405);
		}

		switch (url.pathname) {
			case '/message':
				return jsonResponse({ message: "Hello" }, 200);
			case '/health':
				return runningStatus()
			case '/random':
				return jsonResponse({ random_uuid: crypto.randomUUID() }, 200)

			case '/users/register':
				if (request.method === 'POST') {
					return createUser(request, env)
				} else {
					return jsonResponse({ error: "Method not allowed" }, 405)
				}

			case '/users':
				if (request.method === 'GET') {
					return getUsers(env)
				} else {
					return jsonResponse({ error: "Method not allowed" }, 405)
				}

			case '/expense-lists':
				if (request.method === 'POST') {
					return createExpenseList(request, env)
				} else if (request.method === 'GET') {
					return getExpenseLists(request, env)
				} else if (request.method === 'PATCH') {
					return updateExpenseList(request, env)
				} else {
					return jsonResponse({ error: "Method not allowed" }, 405)
				}

			case '/expenses':
				if (request.method === 'POST') {
					return createExpense(request, env)
				} else {
					return jsonResponse({ error: "Method not allowed" }, 405)
				}
			case '/expenses/payments':
				if (request.method === 'POST') {
					return createExpense(request, env, true)
				} else {
					return jsonResponse({ error: "Method not allowed" }, 405)
				}

			default:
				return jsonResponse({ error: "Not found" }, 404)
		}
	},
};
