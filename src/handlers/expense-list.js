import { jsonResponse, parsePositiveIntParam, roundMoney, verifyJWT } from "./utils";

// Create an expense list
export async function createExpenseList(request, env) {
    const ver = await verifyJWT(request, env);
    if(!ver.verified) return jsonResponse({ error: ver.error }, 401);
    const tokenSubId = ver.userId;

    let body;
    try {
        body = await request.json();
    } catch (err) {
        return jsonResponse({ error: "Invalid JSON payload", detail: err.message }, 400);
    }

    if (!body || typeof body !== "object") {
        return jsonResponse({ error: "JSON body must be an object" }, 400);
    }

    const userId =
        typeof body.user_id === "number" && Number.isInteger(body.user_id) && body.user_id > 0
            ? body.user_id
            : null;

    if (!userId) {
        return jsonResponse({ error: "Field 'user_id' must be a positive integer" }, 400);
    }
    if (typeof body.title !== "string" || !body.title.trim()) {
        return jsonResponse({ error: "Field 'title' is required" }, 400);
    }

    try {
        const inserted = await env.DB
            .prepare("INSERT INTO expense_lists (user_id, title) VALUES (?1, ?2) RETURNING id, title, created_at")
            .bind(userId, body.title.trim())
            .first();

        if (!inserted) {
            return jsonResponse({ error: "Failed to create expense list" }, 500);
        }

        return jsonResponse({
            expense_list_id: inserted.id,
            title: inserted.title,
            created_at: inserted.created_at
        }, 201);

    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 insert expense_list failed:", combined);

        if (combined.includes("NOT NULL constraint failed")) {
            return jsonResponse({ error: "Missing required expense_list fields" }, 400);
        }

        if (combined.includes("no such table")) {
            return jsonResponse({ error: "Database schema not initialized" }, 500);
        }

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Get all expense lists, filter by user_id
export async function getExpenseLists(request, env) {
    const url = new URL(request.url);
    const { value: userId, error } = parsePositiveIntParam(
        url.searchParams.get("user_id"),
        "user_id"
    );

    if (error) {
        return jsonResponse({ error }, 400);
    }

    try {
        const statement = userId !== null
            ? env.DB
                .prepare(
                    "SELECT id, user_id, title, created_at, updated_at FROM expense_lists WHERE user_id = ?1 ORDER BY id ASC"
                )
                .bind(userId)
            : env.DB
                .prepare(
                    "SELECT id, user_id, title, created_at, updated_at FROM expense_lists ORDER BY id ASC"
                );

        const { results } = await statement.all();

        return jsonResponse({ expense_lists: results ?? [] }, 200);
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 get expense lists failed:", combined);

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Update an expense list
export async function updateExpenseList(request, env) {
    let body;
    try {
        body = await request.json();
    } catch (err) {
        return jsonResponse({ error: "Invalid JSON payload", detail: err.message }, 400);
    }

    if (!body || typeof body !== "object") {
        return jsonResponse({ error: "JSON body must be an object" }, 400);
    }

    const id =
        typeof body.id === "number" && Number.isInteger(body.id) && body.id > 0
            ? body.id
            : null;

    if (!id) {
        return jsonResponse({ error: "Field 'id' must be a positive integer" }, 400);
    }
    if (typeof body.title !== "string" || !body.title.trim()) {
        return jsonResponse({ error: "Field 'title' is required" }, 400);
    }

    try {
        const updated = await env.DB
            .prepare("UPDATE expense_lists SET title = ?1, updated_at = datetime('now') WHERE id = ?2 RETURNING id, title, created_at, updated_at")
            .bind(body.title.trim(), id)
            .first();

        if (!updated) {
            return jsonResponse({ error: "Expense list not found" }, 404);
        }

        return jsonResponse({
            expense_list_id: updated.id,
            new_title: updated.title,
            created_at: updated.created_at,
            updated_at: updated.updated_at
        }, 200);

    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 update expense_list failed:", combined);

        if (combined.includes("NOT NULL constraint failed")) {
            return jsonResponse({ error: "Missing required expense_list fields" }, 400);
        }

        if (combined.includes("no such table")) {
            return jsonResponse({ error: "Database schema not initialized" }, 500);
        }

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Get total amount, total expenses, total payments
export async function getExpenseAmounts(env, listId) {
    try {
        const list = await env.DB
            .prepare("SELECT id, user_id, title FROM expense_lists WHERE id = ?1")
            .bind(listId)
            .first();

        if (!list) {
            return jsonResponse({ error: "Expense list not found" }, 404);
        }

        const totals = await env.DB
            .prepare(
                `SELECT
                    COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
                    COALESCE(SUM(CASE WHEN type = 'payment' THEN amount ELSE 0 END), 0) AS total_payments
                 FROM expense_list_items
                 WHERE list_id = ?1`
            )
            .bind(listId)
            .first();

        const totalExpenses = roundMoney(totals?.total_expenses ?? 0);
        const totalPayments = roundMoney(totals?.total_payments ?? 0);
        const remainingBalance = roundMoney(totalExpenses - totalPayments);

        return jsonResponse({
            expense_list_id: list.id,
            title: list.title,
            total_expenses: totalExpenses,
            total_payments: totalPayments,
            remaining_balance: remainingBalance
        }, 200);
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        console.error("D1 get expense list summary failed:", `${message} ${causeMessage}`);
        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Delete an expense list with its items
export async function deleteExpenseList(env, listId) {
    const id = Number(listId);
    if (!Number.isInteger(id) || id <= 0) {
        return jsonResponse({ error: "Invalid list ID" }, 400);
    }

    try {
        const results = await env.DB.batch([
            env.DB.prepare("DELETE FROM expense_list_items WHERE list_id = ?1").bind(id),
            env.DB.prepare("DELETE FROM expense_lists WHERE id = ?1").bind(id),
        ]);

        // results[1] corresponds to deleting from expense_lists
        const parentChanges = results[1]?.meta?.changes ?? 0;
        if (parentChanges === 0) {
            return jsonResponse({ error: "Expense list not found" }, 404);
        }

        return jsonResponse({ deleted: true, id }, 200);
    } catch (err) {
        console.error("Failed to delete expense list:", err);
        return jsonResponse({ error: "Failed to delete expense list" }, 500);
    }
}