import { parsePositiveAmount, jsonResponse } from "./utils";

// Create an expense
export async function createExpense(request, env) {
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
    if (typeof body.type !== "string" || !body.type.trim()) {
        if (body.type !== 'expense' || body.type != 'payment') {
            return jsonResponse({ error: "Field 'type' must have values 'expense'/'payment'" }, 400);
        }
        return jsonResponse({ error: "Field 'type' is required" }, 400);
    }

    const amountRes = parsePositiveAmount(body.amount, "amount");
    if (amountRes.error) return jsonResponse({ error: amountRes.error }, 400);

    try {
        const inserted = await env.DB
            .prepare("INSERT INTO expense_list_items (list_id, title, amount, type) VALUES (?1, ?2, ?3, ?4) RETURNING id, list_id, title, amount, type, created_at")
            .bind(listId, body.title.trim(), amountRes.value, body.type.trim())
            .first();

        if (!inserted) {
            return jsonResponse({ error: "Failed to create expense" }, 500);
        }

        return jsonResponse({
            expense_id: inserted.id,
            expense_list_id: inserted.list_id,
            title: inserted.title,
            amount: inserted.amount,
            type: inserted.type,
            created_at: inserted.created_at
        }, 201);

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