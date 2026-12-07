import { jwtVerify } from "jose";
import { errors as joseErrors } from "jose";

const CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
};

export function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json",
            ...CORS_HEADERS,
        },
    });
}

export async function hashPassword(password) {
    const salt = crypto.randomUUID();
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    const hashHex = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0")
    ).join("");
    return `${salt}:${hashHex}`;
}

export async function verifyPassword(password, storedHash) {
    const [salt, originalHex] = storedHash.split(":");
    if (!salt || !originalHex) return false;

    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest("SHA-256", data);
    const hashHex = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0")
    ).join("");
    return hashHex === originalHex;
}

export function parsePositiveIntParam(rawValue, paramName) {
    if (rawValue === null) {
        return { value: null, error: null };
    }

    if (!/^\d+$/.test(rawValue)) {
        return { value: null, error: `Query param '${paramName}' must be a positive integer` };
    }

    const parsed = Number(rawValue);
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        return { value: null, error: `Query param '${paramName}' must be a positive integer` };
    }

    return { value: parsed, error: null };
}

export function parsePositiveAmount(val, fieldName = "amount") {
    if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) {
        return { value: null, error: `Field '${fieldName}' must be a positive number` };
    }
    // Optional: round to 2 decimal places for currency if you store decimal/paise/rupees
    const rounded = Math.round(val * 100) / 100;
    return { value: rounded, error: null };
}

export function parsePositiveId(rawId) {
    if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
        return null;
    }
    const parsed = Number(rawId);
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        return null;
    }
    return parsed;
}

export function roundMoney(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num * 100) / 100;
}

export async function verifyJWT(request, env) {
    if (!env.JWT_SECRET) {
        console.error("JWT_SECRET is not configured");
        return {verified: false, error: "Internal server error" };
    }

    if(!request || !request.headers) return {verified: false, error: "Invalid request"};

    const authHeader = request.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
        return {verified: false, error: "Missing or invalid Authorization header" };
    }

    const token = authHeader.slice("Bearer ".length).trim();
    if (!token) {
        return {verified: false, error: "Missing token" };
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
            return {verified: false, error: "Token has expired" };
        }
        return {verified: false, error: "Invalid token" };
    }

    const userId = payload.sub;
    if (!userId) {
        return {verified: false, error: "Token missing subject claim" };
    }

    return { verified: true, userId: userId };
}