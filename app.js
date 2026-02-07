/* ============================================
   MONEY MANAGER - Application Logic
   ============================================ */

// --- Category Definitions ---
const CATEGORIES = {
    income: [
        { value: 'salary', label: 'Salary', icon: '💰' },
        { value: 'freelance', label: 'Freelance', icon: '💻' },
        { value: 'investment', label: 'Investment', icon: '📈' },
        { value: 'gift', label: 'Gift', icon: '🎁' },
        { value: 'other-income', label: 'Other', icon: '💵' }
    ],
    expense: [
        { value: 'food', label: 'Food & Dining', icon: '🍔' },
        { value: 'transport', label: 'Transport', icon: '🚗' },
        { value: 'housing', label: 'Housing & Rent', icon: '🏠' },
        { value: 'utilities', label: 'Utilities', icon: '💡' },
        { value: 'entertainment', label: 'Entertainment', icon: '🎬' },
        { value: 'shopping', label: 'Shopping', icon: '🛍️' },
        { value: 'health', label: 'Health', icon: '🏥' },
        { value: 'education', label: 'Education', icon: '📚' },
        { value: 'other-expense', label: 'Other', icon: '📦' }
    ]
};

// --- State ---
let transactions = [];
let currentType = 'income';
let currentFilter = 'all';
let monthlyBudget = 0;

// --- DOM Elements ---
const form = document.getElementById('transaction-form');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const dateInput = document.getElementById('date');
const submitBtn = document.getElementById('submit-btn');
const balanceEl = document.getElementById('balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpensesEl = document.getElementById('total-expenses');
const transactionListEl = document.getElementById('transaction-list');
const emptyMessage = document.getElementById('empty-message');
const budgetAmountInput = document.getElementById('budget-amount');
const setBudgetBtn = document.getElementById('set-budget-btn');
const budgetDisplay = document.getElementById('budget-display');
const budgetSpent = document.getElementById('budget-spent');
const budgetLimit = document.getElementById('budget-limit');
const budgetBarFill = document.getElementById('budget-bar-fill');
const budgetRemaining = document.getElementById('budget-remaining');

// --- Initialize ---
function init() {
    loadFromStorage();
    setDefaultDate();
    updateCategoryOptions();
    setupEventListeners();
    renderTransactions();
    updateDashboard();
    updateBudgetDisplay();
}

// --- Event Listeners ---
function setupEventListeners() {
    // Type toggle buttons
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentType = btn.dataset.type;
            updateCategoryOptions();
            updateSubmitButton();
        });
    });

    // Form submission
    form.addEventListener('submit', handleAddTransaction);

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTransactions();
        });
    });

    // Budget button
    setBudgetBtn.addEventListener('click', handleSetBudget);
}

// --- Set today's date as default ---
function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
}

// --- Update category dropdown based on type ---
function updateCategoryOptions() {
    const options = CATEGORIES[currentType];
    categorySelect.innerHTML = options
        .map(cat => `<option value="${cat.value}">${cat.icon} ${cat.label}</option>`)
        .join('');
}

// --- Update submit button text and color ---
function updateSubmitButton() {
    if (currentType === 'income') {
        submitBtn.textContent = 'Add Income';
        submitBtn.classList.remove('expense-mode');
    } else {
        submitBtn.textContent = 'Add Expense';
        submitBtn.classList.add('expense-mode');
    }
}

// --- Handle adding a transaction ---
function handleAddTransaction(e) {
    e.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = parseFloat(amountInput.value);
    const category = categorySelect.value;
    const date = dateInput.value;

    if (!description || !amount || !category || !date) return;

    const transaction = {
        id: Date.now(),
        type: currentType,
        description: description,
        amount: amount,
        category: category,
        date: date
    };

    transactions.unshift(transaction);
    saveToStorage();
    renderTransactions();
    updateDashboard();
    updateBudgetDisplay();

    // Reset form
    descriptionInput.value = '';
    amountInput.value = '';
    setDefaultDate();
    descriptionInput.focus();
}

// --- Delete a transaction ---
function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveToStorage();
    renderTransactions();
    updateDashboard();
    updateBudgetDisplay();
}

// --- Get category info ---
function getCategoryInfo(type, value) {
    const list = CATEGORIES[type] || [];
    return list.find(c => c.value === value) || { icon: '📄', label: value };
}

// --- Render transaction list ---
function renderTransactions() {
    const filtered = currentFilter === 'all'
        ? transactions
        : transactions.filter(t => t.type === currentFilter);

    if (filtered.length === 0) {
        emptyMessage.style.display = 'block';
        // Remove any existing transaction items
        document.querySelectorAll('.transaction-item').forEach(el => el.remove());
        return;
    }

    emptyMessage.style.display = 'none';

    const html = filtered.map(t => {
        const cat = getCategoryInfo(t.type, t.category);
        const sign = t.type === 'income' ? '+' : '-';
        const formattedDate = new Date(t.date + 'T00:00:00').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        return `
            <div class="transaction-item">
                <div class="transaction-left">
                    <div class="transaction-icon ${t.type}">${cat.icon}</div>
                    <div class="transaction-info">
                        <h4>${escapeHtml(t.description)}</h4>
                        <p>${cat.label} &middot; ${formattedDate}</p>
                    </div>
                </div>
                <div class="transaction-right">
                    <span class="transaction-amount ${t.type}">${sign}$${t.amount.toFixed(2)}</span>
                    <button class="btn-delete" onclick="deleteTransaction(${t.id})" title="Delete">&times;</button>
                </div>
            </div>
        `;
    }).join('');

    // Keep the empty message element, replace everything else
    transactionListEl.innerHTML = `<p class="empty-message" id="empty-message" style="display:none">No transactions yet. Add one above!</p>` + html;
}

// --- Escape HTML to prevent XSS ---
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// --- Update dashboard numbers ---
function updateDashboard() {
    const totalIncome = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpenses;

    balanceEl.textContent = formatCurrency(balance);
    totalIncomeEl.textContent = formatCurrency(totalIncome);
    totalExpensesEl.textContent = formatCurrency(totalExpenses);
}

// --- Format currency ---
function formatCurrency(amount) {
    const sign = amount < 0 ? '-' : '';
    return `${sign}$${Math.abs(amount).toFixed(2)}`;
}

// --- Budget ---
function handleSetBudget() {
    const amount = parseFloat(budgetAmountInput.value);
    if (!amount || amount <= 0) return;

    monthlyBudget = amount;
    saveToStorage();
    updateBudgetDisplay();
    budgetAmountInput.value = '';
}

function updateBudgetDisplay() {
    if (monthlyBudget <= 0) {
        budgetDisplay.style.display = 'none';
        return;
    }

    budgetDisplay.style.display = 'block';

    // Calculate this month's expenses
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyExpenses = transactions
        .filter(t => {
            if (t.type !== 'expense') return false;
            const d = new Date(t.date + 'T00:00:00');
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        })
        .reduce((sum, t) => sum + t.amount, 0);

    const percentage = Math.min((monthlyExpenses / monthlyBudget) * 100, 100);
    const remaining = monthlyBudget - monthlyExpenses;

    budgetSpent.textContent = formatCurrency(monthlyExpenses);
    budgetLimit.textContent = formatCurrency(monthlyBudget);
    budgetBarFill.style.width = percentage + '%';

    // Color coding
    budgetBarFill.classList.remove('warning', 'danger');
    if (percentage >= 90) {
        budgetBarFill.classList.add('danger');
    } else if (percentage >= 70) {
        budgetBarFill.classList.add('warning');
    }

    if (remaining >= 0) {
        budgetRemaining.textContent = `${formatCurrency(remaining)} remaining this month`;
        budgetRemaining.classList.remove('over');
    } else {
        budgetRemaining.textContent = `Over budget by ${formatCurrency(Math.abs(remaining))}!`;
        budgetRemaining.classList.add('over');
    }
}

// --- Local Storage ---
function saveToStorage() {
    localStorage.setItem('mm_transactions', JSON.stringify(transactions));
    localStorage.setItem('mm_budget', JSON.stringify(monthlyBudget));
}

function loadFromStorage() {
    const savedTransactions = localStorage.getItem('mm_transactions');
    const savedBudget = localStorage.getItem('mm_budget');

    if (savedTransactions) {
        transactions = JSON.parse(savedTransactions);
    }
    if (savedBudget) {
        monthlyBudget = JSON.parse(savedBudget);
    }
}

// --- Start the app ---
init();
