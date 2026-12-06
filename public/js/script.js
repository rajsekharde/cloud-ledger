import "./expense-list.js";
import { state } from "./shared.js";
import { displayExpenseLists } from "./expense.js";

const authStatus = document.getElementById("status");
const signOutBtn = document.getElementById("signOutBtn");
const expenseListsGrid = document.getElementById("expenseListsGrid");
const workspace = document.getElementById("workspace");
const ledgersGrid = document.getElementById("ledgersGrid");
const ledgerWorkspace = document.getElementById("ledgerWorkspace");
const tabRegister = document.getElementById("tabRegister");
const tabLogin = document.getElementById("tabLogin");
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const authView = document.getElementById("authView");
const appView = document.getElementById("appView");

// switch between expense list and ledger dashboards
const sectionSelect = document.getElementById("sectionSelect");
const expenseListsView = document.getElementById("expenseListsView");
const ledgersView = document.getElementById("ledgersView");

let hasLoadedLedgers = false;

function syncSectionView(section) {
    const isLedgers = section === "ledgers";

    if (expenseListsView) {
        expenseListsView.hidden = isLedgers;
    }
    if (ledgersView) {
        ledgersView.hidden = !isLedgers;
    }

    if (isLedgers && !hasLoadedLedgers) {
        hasLoadedLedgers = true;
        // Call your ledgers loader here once ready, e.g.:
        // loadLedgers();
    }
}

sectionSelect?.addEventListener("change", (event) => {
    syncSectionView(event.currentTarget.value);
});

// Sync on startup so the visible section matches #sectionSelect
syncSectionView(sectionSelect?.value || "expense-lists");


tabRegister?.addEventListener("click", () => setAuthTab("register"));
tabLogin?.addEventListener("click", () => setAuthTab("login"));
signOutBtn?.addEventListener("click", logout);

// verify stored jwt and login on start up
restoreSessionOnLoad();


// helper functions
function setAuthTab(mode) {
    const isLogin = mode === "login";
    tabLogin.setAttribute("aria-selected", String(isLogin));
    tabRegister.setAttribute("aria-selected", String(!isLogin));
    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;
}

function clearStatus() {
    const el = document.getElementById("status");
    if (!el) return;
    el.textContent = "";
    el.classList.remove("is-error", "is-success");
    el.hidden = true;
}

function showError(message) {
    const el = document.getElementById("status");
    if (!el) return;
    el.textContent = message;
    el.classList.remove("is-success");
    el.classList.add("is-error");
    el.hidden = false;
}

function showSuccess(message) {
    const el = document.getElementById("status");
    if (!el) return;
    el.textContent = message;
    el.classList.remove("is-error");
    el.classList.add("is-success");
    el.hidden = false;
}

function showMainPage() {
    const user = state.loggedInUser;
    
    authView.hidden = true;
    appView.hidden = false;

    if (typeof userBar !== "undefined" && userBar) userBar.hidden = false;

    const badge = document.getElementById("currentUserBadge");
    if (badge) {
        badge.textContent = user.name || user.email;
    }
}


// user registration
registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearStatus()

    const form = e.currentTarget || registerForm;
    const fd = new FormData(form);
    const name = fd.get("name").toString().trim();
    const upi_id = fd.get("upi_id").toString().trim();
    const email = fd.get("email").toString().trim();
    const password = fd.get("password").toString();

    try {
        const response = await fetch("/users/register", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, password, upi_id })
        });

        // Parse the response body as JSON
        const data = await response.json();

        // Check if the HTTP status is 200-299
        if (!response.ok) {
            const errMsg = `HTTP Status: ${response.status}, Error: ${data.error}`;
            showError(errMsg)
            throw new Error(errMsg);
        }

        // console.log(data);

        const userId = data.user_id;
        if (userId) {
            localStorage.setItem("pendingUserId", String(userId));
        }

        form.reset();
        setAuthTab("login");
        
        loginForm.elements.email.value = email;
        
        showSuccess(`Registration confirmed${userId ? ` (ID: ${userId})` : ""}. Please sign in to continue.`);
    } catch (error) {
        // Catches network failures and thrown HTTP errors
        console.error('Failed to fetch data:', error);
        showError(error.message || String(error));
    }
});

// user login
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearStatus();

    const form = e.currentTarget || loginForm;
    const fd = new FormData(form);
    const email = fd.get("email").toString().trim();
    const password = fd.get("password").toString();

    try {
        const response = await fetch("/users/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const resJson = await response.json();

        if (!response.ok) {
            const errMsg = `HTTP Status: ${response.status}, Error: ${resJson?.error || "User sign-in failed"}`
            showError(errMsg)
            throw new Error(errMsg);
        }

        localStorage.removeItem("pendingUserId");
        form.reset();

        state.loggedInUser = resJson.user; // { id, name, email, upi_id, created_at }

        // store current user and jwt in local storage
        localStorage.setItem("activeUser", JSON.stringify(resJson.user));
        localStorage.setItem("accessToken", resJson.access_token)

        // load expense lists for a user
        try {
            const url = new URL("/expense-lists", window.location.origin);
            url.searchParams.set("user_id", resJson.user.id);

            const response = await fetch(url.toString(), {
                method: "GET",
            });

            const resBody = await response.json();
            if (!resBody) {
                console.error("Invalid response body for fetch expense lists");
            }

            // store lists in state
            state.expenseLists = resBody.expense_lists;
            state.expenseListsById = new Map(
                resBody.expense_lists.map((item) => [String(item.id), item])
            );


        } catch (error) {
            console.error("Failed to fetch expense lists:", error);
            showError(error.message || String(error));
        }

        showMainPage();
        displayExpenseLists();
    } catch (error) {
        console.error("Failed to sign in:", error);
        showError(error.message || String(error));
    }
});

// auto login on page load
async function restoreSessionOnLoad() {
    const token = localStorage.getItem('accessToken')
    if (!token) {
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
            state.expenseLists = Array.isArray(listsData?.expense_lists)
                ? listsData.expense_lists
                : [];
            state.expenseListsById = new Map(
                state.expenseLists.map((item) => [String(item.id), item])
            );
        }

        showMainPage(state.loggedInUser);
        displayExpenseLists(state.expenseLists);
    } catch (err) {
        console.error("Session restore failed:", err);
        authView.hidden = false;
        appView.hidden = true;
    }
}

// user logout
function logout() {
    // 1. Remove stored JWT and cached user data
    localStorage.removeItem("accessToken");
    localStorage.removeItem("activeUser");
    localStorage.removeItem("pendingUserId");

    // 2. Reset in-memory app state
    state.pendingLoginUser = null;
    state.loggedInUser = null;
    state.expenseLists = [];
    state.activeExpenseListId = "";
    if ("lists" in state) state.lists = [];
    if ("ledgers" in state) state.ledgers = [];

    // 3. Clear rendered lists and close any open detail drawers
    expenseListsGrid?.replaceChildren();
    ledgersGrid?.replaceChildren();
    if (workspace) workspace.hidden = true;
    if (ledgerWorkspace) ledgerWorkspace.hidden = true;

    const badge = document.getElementById("currentUserBadge");
    if (badge) badge.textContent = "";

    // 4. Reset forms/status and switch back to the login screen
    loginForm?.reset();
    registerForm?.reset();
    clearStatus();
    setAuthTab("login");

    if (appView) appView.hidden = true;
    if (authView) authView.hidden = false;
}
