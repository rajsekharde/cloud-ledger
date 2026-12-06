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