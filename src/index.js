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
import { createUser, getUsers, getUserById, userLogin, handleGetMe } from "./handlers/user";
import { createExpenseList, deleteExpenseList, getExpenseAmounts, getExpenseLists, updateExpenseList } from "./handlers/expense-list";
import { createExpense, getExpenseListItems, updateExpenseListItem, deleteExpenseListItem } from "./handlers/expense-list-item";

export default {
	async fetch(request, env, ctx) {
		const url = new URL(request.url);

		const expenseListAmountsMatch = url.pathname.match(/^\/expense-lists\/([^/]+)\/amounts$/);
		const expenseListItemsMatch = url.pathname.match(/^\/expense-lists\/([^/]+)\/items$/);

		// Dynamic route: /expense-lists/:id/amounts
		if (expenseListAmountsMatch) {
			const listId = parsePositiveId(expenseListAmountsMatch[1]);
			if (!listId) {
				return jsonResponse({ error: "Path parameter 'id' must be a positive integer" }, 400);
			}

			if (request.method === "GET") {
				return getExpenseAmounts(env, listId);
			}
			return jsonResponse({ error: "Method not allowed" }, 405);
		}
		// Dynamic route: /expense-lists/:id/items
		if (expenseListItemsMatch) {
			const listId = parsePositiveId(expenseListItemsMatch[1]);
			if (!listId) {
				return jsonResponse({ error: "Path parameter 'id' must be a positive integer" }, 400);
			}

			if (request.method === "GET") {
				return getExpenseListItems(env, listId);
			}
			return jsonResponse({ error: "Method not allowed" }, 405);
		}

		// Dynamic route: DELETE /expense-list-items/:id
		const expenseByIdMatch = url.pathname.match(/^\/expense-list-items\/([^/]+)$/);
		if (expenseByIdMatch) {
			const itemId = parsePositiveId(expenseByIdMatch[1]);
			if (!itemId) {
				return jsonResponse({ error: "Path parameter 'id' must be a positive integer" }, 400);
			}

			if (request.method === "DELETE") {
				return deleteExpenseListItem(env, itemId);
			}
			return jsonResponse({ error: "Method not allowed" }, 405);
		}

		// Dynamic route: GET /users/:id
		const userByIdMatch = url.pathname.match(/^\/users\/(\d+)$/);
		if (userByIdMatch) {
			const userId = parsePositiveId(userByIdMatch[1]);
			if (!userId) {
				return jsonResponse({ error: "Path parameter 'id' must be a positive integer" }, 400);
			}

			if (request.method === "GET") {
				return getUserById(env, userId);
			}
			return jsonResponse({ error: "Method not allowed" }, 405);
		}

		// Dynamic route: DELETE /expense-lists/:id
		const listByIdMatch = url.pathname.match(/^\/expense-lists\/(\d+)$/);
		if (listByIdMatch) {
			const listId = parsePositiveId(listByIdMatch[1]);
			if (!listId) {
				return jsonResponse({ error: "Path parameter 'id' must be a positive integer" }, 400);
			}

			if (request.method === "DELETE") {
				return deleteExpenseList(env, listId);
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
			case '/users/login':
				if (request.method === 'POST') {
					return userLogin(request, env)
				} else {
					return jsonResponse({ error: "Method not allowed" }, 405)
				}
			case '/auth/me':
				if (request.method === 'GET') {
					return handleGetMe(request, env)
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

			case '/expense-list-items':
				if (request.method === 'PATCH') {
					return updateExpenseListItem(request, env)
				} else {
					return jsonResponse({ error: "Method not allowed" }, 405)
				}

			default:
				return jsonResponse({ error: "Not found" }, 404)
		}
	},
};
