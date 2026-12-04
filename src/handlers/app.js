import { jsonResponse } from "./utils"

// API running status
export function runningStatus() {
    return jsonResponse({status: "running"})
}