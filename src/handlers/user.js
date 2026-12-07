import { jsonResponse, hashPassword, verifyPassword } from "./utils";
import { SignJWT } from "jose";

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

// User login
export async function userLogin(request, env) {
    let body;
    try {
        body = await request.json();
    } catch (err) {
        return jsonResponse({ error: "Invalid JSON payload" }, 400);
    }

    if (!body || typeof body.email !== "string" || !body.email.trim()) {
        return jsonResponse({ error: "Field 'email' is required" }, 400);
    }
    if (typeof body.password !== "string" || !body.password.trim()) {
        return jsonResponse({ error: "Field 'password' is required" }, 400);
    }

    let dbUser;

    try {
        const userRow = await env.DB
            .prepare("SELECT id, name, email, password_hash, upi_id, created_at FROM users WHERE email = ?1")
            .bind(body.email.trim().toLowerCase())
            .first();

        if (!userRow) {
            return jsonResponse({ error: "Incorrect credentials" }, 401);
        }

        dbUser = userRow
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        const combined = `${message} ${causeMessage}`;

        console.error("D1 get user failed:", combined);
        return jsonResponse({ error: "Internal server error" }, 500);
    }

    let passwordMatch = await verifyPassword(body.password, dbUser.password_hash);
    if (!passwordMatch) {
        return jsonResponse({ error: "Incorrect credentials" }, 401);
    }

    if (!env.JWT_SECRET) {
        return jsonResponse({ error: "JWT secret key not found" })
    }
    const secret = new TextEncoder().encode(env.JWT_SECRET);

    const token = await new SignJWT({ sub: String(dbUser.id) })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("7d")
        .sign(secret);
    if (!token) {
        return jsonResponse({ error: "Failed to generate JWT" }, 500);
    }

    return jsonResponse({
        status: "user_verified",
        user: {
            id: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            upi_id: dbUser.upi_id,
            created_at: dbUser.created_at
        },
        access_token: token
    }, 200);
}

// verify jwt token and get user details
import { jwtVerify } from "jose";
import { errors as joseErrors } from "jose";

export async function handleGetMe(request, env) {
    if (!env.JWT_SECRET) {
        console.error("JWT_SECRET is not configured");
        return jsonResponse({ error: "Internal server error" }, 500);
    }

    const authHeader = request.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
        return jsonResponse({ error: "Missing or invalid Authorization header" }, 401);
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
        return jsonResponse({ error: "Missing token" }, 401);
    }

    let payload;
    try {
        const secret = new TextEncoder().encode(env.JWT_SECRET);
        const verified = await jwtVerify(token, secret, {
            algorithms: ["HS256"],
        });
        payload = verified.payload;
    } catch (err) {
        if (err instanceof joseErrors.JWTExpired) {
            return jsonResponse({ error: "Token has expired" }, 401);
        }
        return jsonResponse({ error: "Invalid token" }, 401);
    }

    const userId = payload.sub;
    if (!userId) {
        return jsonResponse({ error: "Token missing subject claim" }, 401);
    }

    let user;
    try {
        user = await env.DB
            .prepare("SELECT id, name, email, upi_id, created_at FROM users WHERE id = ?1")
            .bind(userId)
            .first();
    } catch (err) {
        const message = err?.message || "";
        const causeMessage = err?.cause?.message || "";
        console.error("D1 get user in /auth/me failed:", `${message} ${causeMessage}`.trim());
        return jsonResponse({ error: "Internal server error" }, 500);
    }

    if (!user) {
        return jsonResponse({ error: "User not found" }, 401);
    }

    return jsonResponse({ user }, 200);
}