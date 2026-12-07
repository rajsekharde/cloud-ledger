import { logout, showToast, sleep, state } from "./state.js";

// create expense list
newListForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const newListForm = document.getElementById("newListForm");
    const form = e.currentTarget || newListForm;
    const fd = new FormData(form);
    const title = fd.get("title").toString().trim();

    const user = state.loggedInUser;

    try {
        const response = await fetch("/expense-lists", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
            },
            body: JSON.stringify({ user_id: user.id, title: title })
        });

        // Parse the response body as JSON
        const data = await response.json();

        // Check if the HTTP status is 200-299
        if (!response.ok) {
            const errMsg = `HTTP Status: ${response.status}, Error: ${data.error}`;

            // logout if unauthorized
            if (response.status === 401) {
                logout();
                showToast("Unauthorized", "error");
            }

            showToast(errMsg, "error");
            throw new Error(errMsg);
        }

        // console.log(data);

        // load expense lists for a user
        try {
            const url = new URL("/expense-lists", window.location.origin);
            url.searchParams.set("user_id", user.id);

            const response = await fetch(url.toString(), {
                method: "GET",
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
                }
            });

            const resBody = await response.json();
            if (!resBody) {
                console.error("Invalid response body for fetch expense lists");
                showToast("Invalid response body for fetch expense lists", "error");
            }

            // update state
            state.expenseLists = resBody.expense_lists;
            state.expenseListsById = new Map(
                resBody.expense_lists.map((item) => [String(item.id), item])
            );

            // show toast
            showToast("Expense list created", "success");

        } catch (error) {
            console.error("Failed to fetch expense lists:", error);
            // showError(error.message || String(error));
            showToast("Failed to fetch expense lists", "error");
        }

        displayExpenseLists();

        form.reset();

    } catch (error) {
        // Catches network failures and thrown HTTP errors
        console.error('Failed to create list:', error);
        showToast("Failed to create expense lists", "error");
    }
});


// display expense lists for a user
export function displayExpenseLists() {
    const grid = document.getElementById("expenseListsGrid");
    const expenseLists = state.expenseLists;

    // Clear existing cards first if re-rendering
    grid.replaceChildren();

    for (const item of expenseLists) {
        const card = document.createElement("div");
        card.className = "summary-card";
        card.dataset.id = String(item.id);

        const titleEl = document.createElement("h3");
        titleEl.textContent = item.title;

        const createdEl = document.createElement("p");
        createdEl.textContent = `Created: ${item.created_at}`;

        const updatedEl = document.createElement("p");
        updatedEl.textContent = `Updated: ${item.updated_at}`;

        card.addEventListener("click", async (e) => {
            const listId = e.currentTarget.dataset.id;
            displayList(listId);
        });

        card.append(titleEl, createdEl, updatedEl);
        grid.appendChild(card);
    }
}


// display expenses after clicking on a list card
export async function displayList(list_id, refresh = false) {
    const listId = String(list_id);

    const container = document.getElementById("activeListContainer");

    // close list if it's already active
    if (state.activeExpenseList && listId === String(state.activeExpenseList.id) && !refresh) {
        state.activeExpenseList = null;
        state.activeExpenses = [];
        container.replaceChildren();
        container.hidden = true;
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
    }

    container.replaceChildren();
    container.hidden = false;

    // set loading text
    const loadingText = document.createElement("p");
    loadingText.className = "loadingText";
    loadingText.textContent = "Loading..."

    container.append(loadingText);

    // fetch expenses
    const resp = await fetch(`/expense-lists/${listId}/items`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
        },
    })
    const data = await resp.json();

    const list = state.expenseListsById.get(listId);
    const expenses = data.expense_list_items;

    // store expenses in state
    state.activeExpenseList = list;
    state.activeExpenses = expenses;


    // title
    const title = document.createElement("h2");
    title.textContent = list.title;

    // details
    const detailDiv = document.createElement('div');
    detailDiv.className = "listDetailDiv";

    const timeDiv = document.createElement('div');
    timeDiv.className = "listTimeDiv";

    const created = document.createElement("p");
    created.textContent = `Created: ${list.created_at}`;

    const updated = document.createElement("p");
    updated.textContent = `Updated: ${list.updated_at}`;

    timeDiv.append(created, updated);

    const buttonDiv = document.createElement('div');
    buttonDiv.className = "listButtonDiv";

    // close button
    const closeBtn = document.createElement("button");
    closeBtn.className = "closeListBtn";
    closeBtn.textContent = "Close List";
    closeBtn.addEventListener("click", () => {
        state.activeExpenseList = null;
        state.activeExpenses = [];
        container.replaceChildren();
        container.hidden = true;
        window.scrollTo({ top: 0, behavior: "smooth" });
    })

    // delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "deleteListBtn";
    deleteBtn.textContent = "Delete List";
    deleteBtn.addEventListener("click", async () => {
        const confirmed = window.confirm(`Delete "${list.title || "This expense"}"?`);
        if (!confirmed) {
            return;
        }

        const r1 = await fetch(`/expense-lists/${state.activeExpenseList.id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
            }
        });
        if (!r1.ok) {
            showToast("Failed to delete expense list", "error");
            console.error("Failed to delet list");
            return;
        };

        container.replaceChildren();
        container.hidden = true;

        const r2 = await fetch(`/expense-lists?user_id=${state.loggedInUser.id}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
            }
        })
        const d2 = await r2.json();

        state.expenseLists = d2.expense_lists;
        state.expenseListsById = new Map(
            state.expenseLists.map((item) => [String(item.id), item])
        );
        state.activeExpenseList = null;
        state.activeExpenses = null;

        displayExpenseLists();
        window.scrollTo({ top: 0, behavior: "smooth" });

        showToast("Expense list deleted", "success");
    })

    buttonDiv.append(closeBtn, deleteBtn);

    detailDiv.append(timeDiv, buttonDiv);


    const amountHolder = document.createElement("div");
    amountHolder.className = "expenseAmountsDiv";

    const r1 = await fetch(`/expense-lists/${state.activeExpenseList.id}/amounts`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${localStorage.getItem("accessToken")}`
        }
    });
    const d1 = await r1.json();

    // total_expenses, total_payments, remaining_balance
    const exp = document.createElement("p");
    exp.className = "expenseAmount";
    exp.id = "expenseAmount";
    exp.textContent = `Expenses: Rs.${d1.total_expenses}`;

    const pay = document.createElement("p");
    pay.className = "expenseAmount";
    pay.id = "paymentAmount";
    pay.textContent = `Payments: Rs.${d1.total_payments}`;

    const bal = document.createElement("p");
    bal.className = "expenseAmount";
    bal.id = "balanceAmount";
    bal.textContent = `Balance: Rs.${d1.remaining_balance}`;

    amountHolder.append(exp, pay, bal);


    // create expense form
    const form = document.createElement("form");
    form.id = "createExpenseForm";
    form.className = "createEntryForm";

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.id = "newExpenseTitle";
    titleInput.name = "title";
    titleInput.placeholder = "Title";
    titleInput.required = true;

    const amountInput = document.createElement("input");
    amountInput.type = "number";
    amountInput.id = "newExpenseAmount";
    amountInput.name = "amount";
    amountInput.inputMode = "decimal";
    amountInput.placeholder = "0.00";
    amountInput.step = "0.01";
    amountInput.required = true;

    const button = document.createElement("button");
    button.type = "submit";
    button.textContent = "Add Expense";

    form.append(titleInput, amountInput, button);
    form.addEventListener("submit", async (e) => {
        e.preventDefault()

        const form = e.currentTarget;
        const fd = new FormData(form);

        const listId = state.activeExpenseList.id;
        const title = fd.get("title").toString().trim();
        const amount = fd.get("amount");

        const response = await fetch("/expenses", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem("accessToken")}`
            },
            body: JSON.stringify({ list_id: Number(listId), title: title, amount: Number(amount) })
        });

        const respData = await response.json();

        const resp = await fetch(`/expense-lists/${listId}/items`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
            }
        })
        const data = await resp.json();

        const list = state.expenseListsById.get(listId);
        const expenses = data.expense_list_items;

        // store expenses in state
        state.activeExpenses = expenses;

        const container = document.getElementById("expenseListContainer");
        container.replaceChildren();

        displayList(listId, true);

        showToast("Expense added", "success");
        form.reset();
    })


    const listContainer = document.createElement("div");
    listContainer.className = "listContainer";
    listContainer.id = "expenseListContainer";

    displayExpenses(listContainer);

    // await sleep(); // test loading text
    loadingText.hidden = true;
    container.append(title, detailDiv, amountHolder, form, listContainer);

    // scroll to the active list section
    container.scrollIntoView({
        behavior: "smooth",
        block: "start",
    });
}

async function displayExpenses(listContainer) {
    listContainer.replaceChildren();

    const list = state.activeExpenseList;
    const expenses = state.activeExpenses;

    if (!list || !expenses) return;

    for (const item of expenses) {
        const holder = document.createElement("div");
        holder.className = "expenseEntry";
        holder.dataset.id = String(item.id);

        const title = document.createElement("p");
        title.className = "expenseTitle";
        title.textContent = item.title;

        const delBtn = document.createElement("button");
        delBtn.className = "expenseDeleteBtn";
        delBtn.textContent = "Delete";
        delBtn.dataset.id = String(item.id);
        delBtn.addEventListener("click", async (e) => {
            const itemId = e.currentTarget.dataset.id;
            const listId = state.activeExpenseList.id;

            const resp = await fetch(`/expenses/${itemId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
                }
            })

            const respData = await resp.json();
            if (!respData || !respData.deleted) {
                showToast("Failed to delete item", "error");
                return;
            }
            showToast("Item deleted", "success");

            const r2 = await fetch(`/expense-lists/${listId}/items`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem("accessToken")}`,
                }
            })
            const data = await r2.json();

            const expenses = data.expense_list_items;
            state.activeExpenses = expenses;

            // update amounts
            const r1 = await fetch(`/expense-lists/${state.activeExpenseList.id}/amounts`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem("accessToken")}`
                }
            });
            const d1 = await r1.json();
            
            displayList(listId, true);
        });

        const holder1 = document.createElement("div");
        holder1.className = "expenseHeader";
        holder1.append(title, delBtn);


        const holder2 = document.createElement("div");
        holder2.className = "expenseDetail";

        const created = document.createElement("p");
        created.className = "expenseDate";
        created.textContent = item.created_at;

        const amount = document.createElement("p");
        amount.className = "expenseAmount";
        amount.textContent = item.amount;

        holder2.append(created, amount);

        holder.append(holder1, holder2);
        listContainer.appendChild(holder);
    }
}
