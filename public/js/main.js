import { state, clearState } from "./state.js";
import { displayExpenseLists } from "./expense.js";
import "./user.js";

const loadingView = document.getElementById("loadingView");
const authView = document.getElementById("authView");
const appView = document.getElementById("appView");

// switches from auth page to main page
function showMainPage() {
    const user = state.loggedInUser;
    if(!user) {
        return
    }

    loadingView.hidden = true;
    authView.hidden = true;
    appView.hidden = false;

    if (typeof userBar !== "undefined" && userBar) userBar.hidden = false;

    const badge = document.getElementById("currentUserBadge");
    if (badge) {
        badge.textContent = user.name || user.email;
    }
}

// auto login on page load
async function restoreSession() {
    const token = localStorage.getItem('accessToken')
    if (!token) {
        loadingView.hidden = true;
        authView.hidden = false;
        appView.hidden = true;
        return;
    }

    try {
        // Ask your Worker/API to verify the JWT and return the current user (and/or lists)
        const meResponse = await fetch("/auth/me", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (!meResponse.ok) {
            // Token is expired or invalid
            localStorage.removeItem("accessToken")
            loadingView.hidden = true;
            authView.hidden = false;
            appView.hidden = true;
            return;
        }

        const meData = await meResponse.json();
        state.loggedInUser = meData.user;

        const listsUrl = new URL("/expense-lists", window.location.origin);
        listsUrl.searchParams.set("user_id", String(meData.user.id));

        const listsResponse = await fetch(listsUrl.toString(), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        if (listsResponse.ok) {
            const listsData = await listsResponse.json();
            state.expenseLists = listsData.expense_lists
            state.expenseListsById = new Map(
                state.expenseLists.map((item) => [String(item.id), item])
            );
        }

        showMainPage();
        displayExpenseLists();
    } catch (err) {
        console.error("Session restore failed:", err);
        loadingView.hidden = true;
        authView.hidden = false;
        appView.hidden = true;
    }
}
restoreSession();