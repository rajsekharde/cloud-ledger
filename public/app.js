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
    ledgers: [], // array of ledgers for current user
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


// User login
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

        // load expense lists for a user
        try {
            const url = new URL("/expense-lists", window.location.origin);
            url.searchParams.set("user_id", resJson.user.id);

            const response = await fetch(url.toString(), {
                method: "GET",
            });

            const resBody = await response.json();
            if(!resBody) {
                console.error("Invalid response body for fetch expense lists");
            }

            state.lists = resBody.expense_lists;
            // console.log(state);

            showMainPage(resJson.user);
        } catch(error) {
            console.error("Failed to fetch expense lists:", error);
            showError(error.message || String(error));
        }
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

    displayExpenseLists()

    if (typeof userBar !== "undefined" && userBar) userBar.hidden = false;

    const badge = document.getElementById("currentUserBadge");
    if (badge) {
        badge.textContent = user.name || user.email;
    }
}

// display expense lists for a user
function displayExpenseLists() {
    const grid = document.getElementById("expenseListsGrid");
    const expenseLists = state.lists;

    // Clear existing cards first if re-rendering
    grid.replaceChildren();

    for (const item of expenseLists) {
        const card = document.createElement("div");
        card.className = "summary-card";
        card.dataset.id = String(item.id);

        const titleEl = document.createElement("h3");
        titleEl.textContent = item.title;

        card.append(titleEl);
        grid.appendChild(card);
    }
}