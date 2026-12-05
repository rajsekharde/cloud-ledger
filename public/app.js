tabRegister.addEventListener("click", () => {
    setAuthTab("register")
})
tabLogin.addEventListener("click", () => {
    setAuthTab("login")
})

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
                'Content-Type': 'application/json',
                // Add auth tokens here if required by your backend:
                'Authorization': 'Bearer YOUR_TOKEN_HERE'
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