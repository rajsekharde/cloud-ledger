import { state } from "./shared.js";
import { displayList } from "./expense.js";

const newListForm = document.getElementById("newListForm");
const createListBtn = document.getElementById("createListBtn");

function loadStoredUser(storageKey = "activeUser") {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;

    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") {
            return null;
        }
        return parsed;
    } catch (error) {
        console.error("Failed to parse stored user from localStorage:", error);
        localStorage.removeItem(storageKey);
        return null;
    }
  }

// create expense list
newListForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const form = e.currentTarget || newListForm;
    const fd = new FormData(form);
    const title = fd.get("title").toString().trim();

    const user = state.loggedInUser;

    try {
        const response = await fetch("/expense-lists", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ user_id: user.id, title: title })
        });

        // Parse the response body as JSON
        const data = await response.json();

        // Check if the HTTP status is 200-299
        if (!response.ok) {
            const errMsg = `HTTP Status: ${response.status}, Error: ${data.error}`;
            // showError(errMsg)
            throw new Error(errMsg);
        }

        // console.log(data);

        // load expense lists for a user
        try {
            const url = new URL("/expense-lists", window.location.origin);
            url.searchParams.set("user_id", user.id);

            const response = await fetch(url.toString(), {
                method: "GET",
            });

            const resBody = await response.json();
            if (!resBody) {
                console.error("Invalid response body for fetch expense lists");
            }

            // update state
            state.expenseLists = resBody.expense_lists;
            state.expenseListsById = new Map(
                resBody.expense_lists.map((item) => [String(item.id), item])
            );

        } catch (error) {
            console.error("Failed to fetch expense lists:", error);
            showError(error.message || String(error));
        }

        displayExpenseLists();

        form.reset();
    } catch (error) {
        // Catches network failures and thrown HTTP errors
        console.error('Failed to create list:', error);
        showError(error.message || String(error));
    }
});
