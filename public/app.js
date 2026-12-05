tabRegister.addEventListener("click", () => {
    setAuthTab("register")
})
tabLogin.addEventListener("click", () => {
    setAuthTab("login")
})


// main page display
const sectionSelect = document.getElementById("sectionSelect");
const expenseListsView = document.getElementById("expenseListsView");
const ledgersView = document.getElementById("ledgersView");

let loadedLedgersOnce = false;

function syncSectionView(section) {
    const isLedgers = section === "ledgers";

    if (expenseListsView) {
        expenseListsView.hidden = isLedgers;
    }
    if (ledgersView) {
        ledgersView.hidden = !isLedgers;
    }

    if (isLedgers && !loadedLedgersOnce) {
        loadedLedgersOnce = true;
        // loadLedgers(); // call your ledgers loader function here
    }
}

sectionSelect?.addEventListener("change", (e) => {
    syncSectionView(e.target.value);
});

// Initialize on page load ("expense-lists" is selected by default)
syncSectionView(sectionSelect?.value || "expense-lists");


const state = {
    user: null,        // { user_id, name, email, upi_id, created_at } when signed in
    lists: [],         // array of expense lists for the current user
    activeListId: "",  // ID of whichever list is currently selected in the sidebar
};


// User registration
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


// User login (temporary GET /users/:id flow before JWT auth)
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearStatus();

    const form = e.currentTarget || loginForm;
    const fd = new FormData(form);
    const email = fd.get("email").toString().trim();
    const password = fd.get("password").toString(); // kept for when real login/JWT is added

    try {
        let userId = localStorage.getItem("pendingUserId");

        // Fallback if userId wasn't stored in localStorage: look up by email via GET /users
        if (!userId) {
            userId = 1;
        }

        const response = await fetch(`/users/${encodeURIComponent(userId)}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                // Add 'Authorization': 'Bearer ...' here once JWT is ready
            },
        });

        const user = await response.json();

        if (!response.ok) {
            const errMsg = `HTTP Status: ${response.status}, Error: ${user?.error || "Failed to fetch user"}`
            showError(errMsg)
            throw new Error(errMsg);
        }

        localStorage.removeItem("pendingUserId");
        form.reset();
        showMainPage(user);

        // Next step: load this user's expense lists
        // await loadLists(user.user_id);
    } catch (error) {
        console.error("Failed to sign in:", error);
        showError(error.message || String(error));
    }
});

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

function showMainPage(user) {
    state.user = user; // { user_id, name, email, upi_id, created_at }
    localStorage.setItem("activeUser", JSON.stringify(user));

    authView.hidden = true;
    appView.hidden = false;
    if (typeof userBar !== "undefined" && userBar) userBar.hidden = false;

    const badge = document.getElementById("currentUserBadge");
    if (badge) {
        badge.textContent = user.name || user.email;
    }
}