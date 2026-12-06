import { state } from "./shared.js";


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

        card.addEventListener("click", (e) => displayList(e));

        card.append(titleEl, createdEl, updatedEl);
        grid.appendChild(card);
    }
}


// display expenses after clicking on a list card
export async function displayList(e) {
    const container = document.getElementById("activeListContainer");
    container.replaceChildren();

    const listId = e.currentTarget.dataset.id;

    // fetch expenses
    const resp = await fetch(`/expense-lists/${listId}/items`, {
        method: 'GET'
    })
    const data = await resp.json();

    const list = state.expenseListsById.get(listId);
    const expenses = data.expense_list_items;


    // details
    const detailDiv = document.createElement('div');
    detailDiv.className = "listDetailDiv";

    const title = document.createElement("h2");
    title.textContent = list.title;

    const created = document.createElement("p");
    created.textContent = list.created_at;

    const updated = document.createElement("p");
    updated.textContent = list.updated_at;

    detailDiv.append(title, created, updated);


    // close button
    const closeBtn = document.createElement("button");
    closeBtn.className = "closeListBtn";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", () => {
        container.replaceChildren();
    })


    // create expense form
    const form = document.createElement("form");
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


    const listContainer = document.createElement("div");
    listContainer.className = "listContainer";

    for (const item of expenses) {
        const holder = document.createElement("div");
        holder.className = "expenseEntry";
        holder.dataset.id = String(item.id);

        const title = document.createElement("p");
        title.className = "expenseTitle";
        title.textContent = item.title;

        const created = document.createElement("p");
        created.className = "expenseDate";
        created.textContent = item.created_at;

        const amount = document.createElement("p");
        amount.className = "expenseAmount";
        amount.textContent = item.amount;

        holder.append(title, created, amount);
        listContainer.appendChild(holder);
    }

    // delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "deleteListBtn";
    deleteBtn.textContent = "Delete List";
    deleteBtn.addEventListener("click", () => {
        container.replaceChildren();
    })

    container.append(detailDiv, closeBtn, form, listContainer, deleteBtn);
}