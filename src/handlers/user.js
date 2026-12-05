import { jsonResponse, hashPassword } from "./utils";

// Create a user
export async function createUser(request, env) {
    let body;
    try {
        body = await request.json();
    } catch (err) {
        return jsonResponse({ error: "Invalid JSON payload", detail: err.message }, 400);
    }

    if (!body || typeof body.name !== "string" || !body.name.trim()) {
        return jsonResponse({ error: "Field 'name' is required" }, 400);
    }
    if (typeof body.email !== "string" || !body.email.trim()) {
        return jsonResponse({ error: "Field 'email' is required" }, 400);
    }
    if (typeof body.password !== "string" || !body.password.trim()) {
        return jsonResponse({ error: "Field 'password' is required" }, 400);
    }
    if (typeof body.upi_id !== "string" || !body.upi_id.trim()) {
        return jsonResponse({ error: "Field 'upi_id' is required" }, 400);
    }

    const password_hash = await hashPassword(body.password);

    try {
        const inserted = await env.DB
            .prepare("INSERT INTO users (name, email, password_hash, upi_id) VALUES (?1, ?2, ?3, ?4) RETURNING id")
            .bind(body.name.trim(), body.email.trim().toLowerCase(), password_hash, body.upi_id.trim())
            .first();

        if (!inserted) {
            return jsonResponse({ error: "Failed to create user" }, 500);
        }

        return jsonResponse({ user_id: inserted.id }, 201);
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 insert user failed:", combined);

        if (combined.includes("UNIQUE constraint failed")) {
            return jsonResponse({ error: "An account with this email or upi_id already exists" }, 409);
        }

        if (combined.includes("NOT NULL constraint failed")) {
            return jsonResponse({ error: "Missing required user fields" }, 400);
        }

        if (combined.includes("no such table")) {
            return jsonResponse({ error: "Database schema not initialized" }, 500);
        }

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Get details of all users
export async function getUsers(env) {
    try {
        const { results } = await env.DB
            .prepare("SELECT id, name, email, upi_id, created_at FROM users ORDER BY id ASC")
            .all();

        return jsonResponse({ users: results ?? [] }, 200);
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 get users failed:", combined);

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}

// Get user details by id
export async function getUserById(env, userId) {
    try {
        const result = await env.DB
            .prepare("SELECT id, name, email, upi_id, created_at FROM users WHERE id = ?1")
            .bind(userId)
            .first();

        if (!result) {
            return jsonResponse({ error: "User not found" }, 404);
        }

        return jsonResponse({
            user_id: result.id,
            name: result.name,
            email: result.email,
            upi_id: result.upi_id,
            created_at: result.created_at
        }, 200);
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 get user failed:", combined);

        return jsonResponse({ error: "Internal server error" }, 500);
    }
}