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

const loadingView = document.getElementById("loadingView");
const authView = document.getElementById("authView");
const appView = document.getElementById("appView");

const activeList = document.getElementById("activeListContainer");

const sectionSelect = document.getElementById("sectionSelect");
const expenseListsView = document.getElementById("expenseListsView");
const ledgersView = document.getElementById("ledgersView");

// global app state
export const state = {
    registeredUser: null,
    loggedInUser: null,
    expenseLists: [],
    expenseListsById: new Map(),
    activeExpenseList: null,
    activeExpenses: []
};

export function clearState() {
    state.registeredUser = null;
    state.loggedInUser = null;
    state.expenseLists = [],
        state.expenseListsById = new Map();
    state.activeExpenseList = null;
    state.activeExpenses = [];
}

export function showToast(message, type = "info", durationMs = 3000) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast--${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, durationMs);
}

// user logout
export function logout() {
    // 1. Remove stored JWT and cached user data
    localStorage.removeItem("accessToken");

    // 2. Reset in-memory app state
    clearState()

    // 3. Clear rendered lists and close any open detail drawers
    expenseListsGrid?.replaceChildren();
    ledgersGrid?.replaceChildren();
    activeList.replaceChildren();

    const badge = document.getElementById("currentUserBadge");
    if (badge) badge.textContent = "";

    // 4. Reset forms/status and switch back to the login screen
    loginForm?.reset();
    registerForm?.reset();

    if (appView) appView.hidden = true;
    if (authView) authView.hidden = false;

    showToast("Signed Out", "success");
}
document.getElementById("signOutBtn").addEventListener("click", () => logout());


export function sleep(sec = 2) {
    return new Promise((resolve) => setTimeout(resolve, sec * 1000));
}