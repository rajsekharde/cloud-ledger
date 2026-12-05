import { jsonResponse } from "./utils";

// Create an expense list
export async function createExpenseList(request, env) {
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