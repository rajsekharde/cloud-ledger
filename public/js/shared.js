// global app state
export const state = {
    pendingLoginUser: null,
    loggedInUser: null,
    expenseLists: [],
    activeExpenseListId: "",
};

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

        card.append(titleEl, createdEl, updatedEl);
        grid.appendChild(card);
    }
}