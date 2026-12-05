import { parsePositiveAmount, jsonResponse } from "./utils";

// Create an expense
export async function createExpense(request, env, isPayment = false) {
    let body;
    try {
        body = await request.json();
    } catch (err) {
        return jsonResponse({ error: "Invalid JSON payload", detail: err.message }, 400);
    }

    if (!body || typeof body !== "object") {
        return jsonResponse({ error: "JSON body must be an object" }, 400);
    }

    const listId =
        typeof body.list_id === "number" && Number.isInteger(body.list_id) && body.list_id > 0
            ? body.list_id
            : null;

    if (!listId) {
        return jsonResponse({ error: "Field 'list_id' must be a positive integer" }, 400);
    }
    if (typeof body.title !== "string" || !body.title.trim()) {
        return jsonResponse({ error: "Field 'title' is required" }, 400);
    }

    let type = 'expense'
    if (isPayment) {
        type = 'payment'
    }

    const amountRes = parsePositiveAmount(body.amount, "amount");
    if (amountRes.error) return jsonResponse({ error: amountRes.error }, 400);

    try {
        const inserted = await env.DB
            .prepare("INSERT INTO expense_list_items (list_id, title, amount, type) VALUES (?1, ?2, ?3, ?4) RETURNING id, list_id, title, amount, type, created_at")
            .bind(listId, body.title.trim(), amountRes.value, type)
            .first();

        if (!inserted) {
            if (isPayment) {
                return jsonResponse({ error: "Failed to create payment" }, 500);
            } else {
                return jsonResponse({ error: "Failed to create expense" }, 500);
            }
        }

        if (isPayment) {
            return jsonResponse({
                payment_id: inserted.id,
                expense_list_id: inserted.list_id,
                title: inserted.title,
                amount: inserted.amount,
                type: inserted.type,
                created_at: inserted.created_at
            }, 201);
        } else {
            return jsonResponse({
                expense_id: inserted.id,
                expense_list_id: inserted.list_id,
                title: inserted.title,
                amount: inserted.amount,
                type: inserted.type,
                created_at: inserted.created_at
            }, 201);
        }

    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 insert expense_list_item failed:", combined);

        if (combined.includes("NOT NULL constraint failed")) {
            return jsonResponse({ error: "Missing required expense_list fields" }, 400);
        }

        if (combined.includes("no such table")) {
            return jsonResponse({ error: "Database schema not initialized" }, 500);
        }

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Get all items for an expense list
export async function getExpenseListItems(env, listId) {
    try {
        const rows = env.DB
            .prepare(
                "SELECT id, list_id, title, amount, type, created_at, updated_at FROM expense_list_items WHERE list_id = ?1 ORDER BY id ASC"
            )
            .bind(listId)

        const { results } = await rows.all();

        return jsonResponse({ expense_list_items: results ?? [] }, 200);
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 get expense list items failed:", combined);

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Update an expense list item
export async function updateExpenseListItem(request, env) {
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

    const amountRes = parsePositiveAmount(body.amount, "amount");
    if (amountRes.error) return jsonResponse({ error: amountRes.error }, 400);

    try {
        const updated = await env.DB
            .prepare("UPDATE expense_list_items SET title = ?1, amount = ?2, updated_at = datetime('now') WHERE id = ?3 RETURNING id, list_id, title, amount, created_at, updated_at")
            .bind(body.title.trim(), amountRes.value, id)
            .first();

        if (!updated) {
            return jsonResponse({ error: "Expense list not found" }, 404);
        }

        return jsonResponse({
            item_id: updated.id,
            list_id: updated.list_id,
            new_title: updated.title,
            new_amount: updated.amount,
            created_at: updated.created_at,
            updated_at: updated.updated_at
        }, 200);

    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 update expense_list_item failed:", combined);

        if (combined.includes("NOT NULL constraint failed")) {
            return jsonResponse({ error: "Missing required expense_list fields" }, 400);
        }

        if (combined.includes("no such table")) {
            return jsonResponse({ error: "Database schema not initialized" }, 500);
        }

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Delete an expense list item
export async function deleteExpenseListItem(env, itemId) {
    try {
        const deleted = await env.DB
            .prepare(
                `DELETE FROM expense_list_items
				 WHERE id = ?1
				 RETURNING id, list_id, title, amount, type, created_at`
            )
            .bind(itemId)
            .first();

        if (!deleted) {
            return jsonResponse({ error: "Expense list item not found" }, 404);
        }

        return jsonResponse(
            {
                deleted: true,
                item: deleted,
            },
            200
        );
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 delete expense_list_item failed:", combined);

        if (combined.includes("no such table")) {
            return jsonResponse({ error: "Database schema not initialized" }, 500);
        }

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}