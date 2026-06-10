// ===================================================================
// FINANCE TRACKER — Full App Logic
// ===================================================================

// ===== DEFAULT CATEGORIES =====
const DEFAULT_CATEGORIES = [
  'Food', 'Transport', 'Data', 'Electricity', 'Rent',
  'School Fees', 'Airtime', 'Clothing', 'Health', 'Entertainment', 'Other'
];

const CATEGORY_COLORS = {
  'Food':         '#f97316',
  'Transport':    '#3b82f6',
  'Data':         '#8b5cf6',
  'Electricity':  '#eab308',
  'Rent':         '#ef4444',
  'School Fees':  '#ec4899',
  'Airtime':      '#14b8a6',
  'Clothing':     '#f43f5e',
  'Health':       '#10b981',
  'Entertainment':'#6366f1',
  'Other':        '#6b7280',
};

const INCOME_TYPE_LABELS = {
  'salary':       '💼 Salary',
  'business':     '🏪 Business',
  'side-hustle':  '⚡ Side Hustle',
  'other':        '📦 Other',
};

// Random nice color for custom categories
function getColorForCategory(name) {
  if (CATEGORY_COLORS[name]) return CATEGORY_COLORS[name];
  // Deterministic hash color
  var hash = 0;
  for (var i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  var hue = Math.abs(hash) % 360;
  return 'hsl(' + hue + ', 65%, 55%)';
}

// ===== DOM ELEMENTS =====
var DOM = {};

function cacheDom() {
  // Nav
  DOM.bottomNav = document.getElementById('bottom-nav');
  DOM.navItems = document.querySelectorAll('.nav-item');
  DOM.tabViews = document.querySelectorAll('.tab-view');

  // Expense
  DOM.expenseName = document.getElementById('expense-name');
  DOM.expenseAmount = document.getElementById('expense-amount');
  DOM.expenseCategory = document.getElementById('expense-category');
  DOM.btnAddExpense = document.getElementById('btn-add-expense');
  DOM.expenseList = document.getElementById('expense-list');
  DOM.totalAmount = document.getElementById('total-amount');
  DOM.expenseItemCount = document.getElementById('expense-item-count');
  DOM.filterBar = document.getElementById('expense-filter-bar');

  // Income
  DOM.incomeSource = document.getElementById('income-source');
  DOM.incomeAmount = document.getElementById('income-amount');
  DOM.incomeType = document.getElementById('income-type');
  DOM.btnAddIncome = document.getElementById('btn-add-income');
  DOM.incomeList = document.getElementById('income-list');
  DOM.totalIncome = document.getElementById('total-income');
  DOM.incomeItemCount = document.getElementById('income-item-count');

  // Budget
  DOM.budgetTotalLimit = document.getElementById('budget-total-limit');
  DOM.btnSaveBudget = document.getElementById('btn-save-budget');
  DOM.btnPrevMonth = document.getElementById('btn-prev-month');
  DOM.btnNextMonth = document.getElementById('btn-next-month');
  DOM.budgetMonthLabel = document.getElementById('budget-month-label');
  DOM.budgetOverviewMonth = document.getElementById('budget-overview-month');
  DOM.budgetTotalValues = document.getElementById('budget-total-values');
  DOM.budgetTotalFill = document.getElementById('budget-total-fill');
  DOM.budgetTotalPct = document.getElementById('budget-total-pct');
  DOM.categoryBudgets = document.getElementById('category-budgets');

  // Dashboard
  DOM.dashTotalIncome = document.getElementById('dash-total-income');
  DOM.dashTotalExpenses = document.getElementById('dash-total-expenses');
  DOM.dashSavings = document.getElementById('dash-savings');
  DOM.dashBudgetPct = document.getElementById('dash-budget-pct');
  DOM.dashCategoryBars = document.getElementById('dash-category-bars');
  DOM.cashflowChart = document.getElementById('cashflow-chart');

  // Modal
  DOM.modalOverlay = document.getElementById('modal-overlay');
  DOM.modalClose = document.getElementById('modal-close');
  DOM.customCategoryName = document.getElementById('custom-category-name');
  DOM.btnSaveCategory = document.getElementById('btn-save-category');

  // Toast
  DOM.toast = document.getElementById('toast');
}

// ===== STATE =====
var state = {
  expenses: [],
  incomes: [],
  budgets: {},       // { "2026-06": { totalLimit: 150000, categoryLimits: { Food: 20000 } } }
  categories: [],
  activeFilter: 'all',
  budgetMonth: getCurrentMonthKey(),
};

function getCurrentMonthKey() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function monthKeyToLabel(key) {
  var parts = key.split('-');
  var d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1);
  return d.toLocaleDateString('en-NG', { month: 'long', year: 'numeric' });
}

// ===== PERSISTENCE =====
function loadState() {
  try {
    // Migrate old expenses format
    var oldExpenses = JSON.parse(localStorage.getItem('expenses'));
    if (oldExpenses && Array.isArray(oldExpenses)) {
      // Migrate: add category field
      oldExpenses.forEach(function(exp) {
        if (!exp.category) exp.category = 'Other';
      });
      state.expenses = oldExpenses;
      localStorage.removeItem('expenses');
      saveState();
    }

    var saved = localStorage.getItem('financeTracker');
    if (saved) {
      var parsed = JSON.parse(saved);
      state.expenses = parsed.expenses || [];
      state.incomes = parsed.incomes || [];
      state.budgets = parsed.budgets || {};
      state.categories = parsed.categories || [];
    }
  } catch (e) {
    console.error('Failed to load state:', e);
  }

  // Ensure default categories are included
  DEFAULT_CATEGORIES.forEach(function(cat) {
    if (state.categories.indexOf(cat) === -1) {
      state.categories.push(cat);
    }
  });
}

function saveState() {
  localStorage.setItem('financeTracker', JSON.stringify({
    expenses: state.expenses,
    incomes: state.incomes,
    budgets: state.budgets,
    categories: state.categories,
  }));
}

// ===== HELPERS =====
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatNaira(amount) {
  return '₦' + Number(amount).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatNairaShort(amount) {
  if (amount >= 1000000) return '₦' + (amount / 1000000).toFixed(1) + 'M';
  if (amount >= 1000) return '₦' + (amount / 1000).toFixed(1) + 'K';
  return '₦' + amount.toFixed(0);
}

function formatDate(timestamp) {
  var d = new Date(timestamp);
  return d.toLocaleDateString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function escapeHtml(text) {
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}

function getMonthExpenses(monthKey) {
  return state.expenses.filter(function(exp) {
    var d = new Date(exp.createdAt);
    var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    return key === monthKey;
  });
}

function getMonthIncomes(monthKey) {
  return state.incomes.filter(function(inc) {
    var d = new Date(inc.createdAt);
    var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    return key === monthKey;
  });
}

// ===== TOAST =====
var toastTimeout = null;
function showToast(message, type) {
  type = type || 'success';
  DOM.toast.textContent = message;
  DOM.toast.className = 'toast toast-' + type;
  void DOM.toast.offsetWidth;
  DOM.toast.classList.add('show');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(function() {
    DOM.toast.classList.remove('show');
  }, 3000);
}

// ===== TAB NAVIGATION =====
function switchTab(tabId) {
  DOM.tabViews.forEach(function(view) {
    view.classList.remove('active');
  });
  DOM.navItems.forEach(function(item) {
    item.classList.remove('active');
  });

  var targetView = document.getElementById(tabId);
  if (targetView) targetView.classList.add('active');

  var targetNav = document.querySelector('[data-tab="' + tabId + '"]');
  if (targetNav) targetNav.classList.add('active');

  // Refresh view data
  if (tabId === 'tab-dashboard') renderDashboard();
  if (tabId === 'tab-expenses') renderExpenses();
  if (tabId === 'tab-income') renderIncomeList();
  if (tabId === 'tab-budget') renderBudget();

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== CATEGORY MANAGEMENT =====
function populateCategoryDropdown() {
  DOM.expenseCategory.innerHTML = '';
  state.categories.forEach(function(cat) {
    var opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    DOM.expenseCategory.appendChild(opt);
  });
  // Add "custom" option
  var optCustom = document.createElement('option');
  optCustom.value = '__custom__';
  optCustom.textContent = '+ Add Custom…';
  DOM.expenseCategory.appendChild(optCustom);
}

function renderFilterChips() {
  DOM.filterBar.innerHTML = '';

  var allChip = document.createElement('button');
  allChip.className = 'filter-chip' + (state.activeFilter === 'all' ? ' active' : '');
  allChip.textContent = 'All';
  allChip.dataset.filter = 'all';
  allChip.addEventListener('click', function() { setFilter('all'); });
  DOM.filterBar.appendChild(allChip);

  // Only show categories that have expenses
  var usedCats = {};
  state.expenses.forEach(function(exp) {
    usedCats[exp.category] = true;
  });

  state.categories.forEach(function(cat) {
    if (!usedCats[cat]) return;
    var chip = document.createElement('button');
    chip.className = 'filter-chip' + (state.activeFilter === cat ? ' active' : '');
    chip.textContent = cat;
    chip.dataset.filter = cat;
    chip.addEventListener('click', function() { setFilter(cat); });
    DOM.filterBar.appendChild(chip);
  });
}

function setFilter(filterVal) {
  state.activeFilter = filterVal;
  renderFilterChips();
  renderExpenseList();
}

function openCustomCategoryModal() {
  DOM.modalOverlay.classList.add('show');
  DOM.customCategoryName.value = '';
  setTimeout(function() { DOM.customCategoryName.focus(); }, 200);
}

function closeModal() {
  DOM.modalOverlay.classList.remove('show');
}

function addCustomCategory() {
  var name = DOM.customCategoryName.value.trim();
  if (!name) {
    showToast('Please enter a category name', 'error');
    return;
  }
  if (state.categories.indexOf(name) !== -1) {
    showToast('Category already exists', 'error');
    return;
  }
  state.categories.push(name);
  saveState();
  populateCategoryDropdown();
  DOM.expenseCategory.value = name;
  closeModal();
  showToast('Category "' + name + '" added');
}

// ===== EXPENSE CRUD =====
function addExpense() {
  var name = DOM.expenseName.value.trim();
  var amountStr = DOM.expenseAmount.value.trim();
  var category = DOM.expenseCategory.value;

  if (category === '__custom__') {
    openCustomCategoryModal();
    return;
  }

  if (!name) {
    showToast('Please enter an expense name', 'error');
    DOM.expenseName.focus();
    return;
  }
  if (!amountStr || isNaN(amountStr) || Number(amountStr) <= 0) {
    showToast('Please enter a valid amount', 'error');
    DOM.expenseAmount.focus();
    return;
  }

  var amount = parseFloat(Number(amountStr).toFixed(2));

  var expense = {
    id: generateId(),
    name: name,
    amount: amount,
    category: category,
    createdAt: Date.now(),
  };

  state.expenses.unshift(expense);
  saveState();

  DOM.expenseName.value = '';
  DOM.expenseAmount.value = '';
  DOM.expenseName.focus();

  renderExpenses();
  showToast('Expense added — ' + formatNaira(amount));

  // Check budget alerts
  checkBudgetAlerts(category, amount);
}

function removeExpense(id, element) {
  element.classList.add('removing');
  element.addEventListener('animationend', function() {
    state.expenses = state.expenses.filter(function(exp) { return exp.id !== id; });
    saveState();
    renderExpenses();
    showToast('Expense removed');
  }, { once: true });
}

function renderExpenseList() {
  var filtered = state.activeFilter === 'all'
    ? state.expenses
    : state.expenses.filter(function(exp) { return exp.category === state.activeFilter; });

  DOM.expenseList.innerHTML = '';

  if (filtered.length === 0) {
    DOM.expenseList.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-icon">📋</div>' +
        '<div class="empty-text">No expenses yet</div>' +
        '<div class="empty-subtext">Add your first expense above</div>' +
      '</div>';
  } else {
    filtered.forEach(function(expense) {
      DOM.expenseList.appendChild(createExpenseElement(expense));
    });
  }

  // Update total
  var total = state.expenses.reduce(function(sum, exp) { return sum + exp.amount; }, 0);
  DOM.totalAmount.textContent = formatNaira(total);
  DOM.totalAmount.classList.remove('bump');
  void DOM.totalAmount.offsetWidth;
  DOM.totalAmount.classList.add('bump');

  DOM.expenseItemCount.textContent = filtered.length + (filtered.length === 1 ? ' item' : ' items');
}

function createExpenseElement(expense) {
  var li = document.createElement('li');
  li.className = 'expense-item';
  li.dataset.id = expense.id;

  var color = getColorForCategory(expense.category);

  li.innerHTML =
    '<div class="expense-info">' +
      '<span class="expense-name" title="' + escapeHtml(expense.name) + '">' +
        '<span class="cat-bar-dot" style="background:' + color + '"></span>' +
        escapeHtml(expense.name) +
      '</span>' +
      '<div class="expense-meta">' +
        '<span class="expense-date">' + formatDate(expense.createdAt) + '</span>' +
        '<span class="category-badge" style="background:' + color + '22; color:' + color + '">' + escapeHtml(expense.category) + '</span>' +
      '</div>' +
    '</div>' +
    '<span class="expense-amount amount-expense">' + formatNaira(expense.amount) + '</span>' +
    '<button class="btn-remove" title="Remove" aria-label="Remove ' + escapeHtml(expense.name) + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<polyline points="3 6 5 6 21 6"></polyline>' +
        '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
        '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
        '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>' +
      '</svg>' +
    '</button>';

  li.querySelector('.btn-remove').addEventListener('click', function() {
    removeExpense(expense.id, li);
  });

  return li;
}

function renderExpenses() {
  renderFilterChips();
  renderExpenseList();
}

// ===== INCOME CRUD =====
function addIncome() {
  var source = DOM.incomeSource.value.trim();
  var amountStr = DOM.incomeAmount.value.trim();
  var type = DOM.incomeType.value;

  if (!source) {
    showToast('Please enter an income source', 'error');
    DOM.incomeSource.focus();
    return;
  }
  if (!amountStr || isNaN(amountStr) || Number(amountStr) <= 0) {
    showToast('Please enter a valid amount', 'error');
    DOM.incomeAmount.focus();
    return;
  }

  var amount = parseFloat(Number(amountStr).toFixed(2));

  var income = {
    id: generateId(),
    source: source,
    amount: amount,
    type: type,
    createdAt: Date.now(),
  };

  state.incomes.unshift(income);
  saveState();

  DOM.incomeSource.value = '';
  DOM.incomeAmount.value = '';
  DOM.incomeSource.focus();

  renderIncomeList();
  showToast('Income added — ' + formatNaira(amount));
}

function removeIncome(id, element) {
  element.classList.add('removing');
  element.addEventListener('animationend', function() {
    state.incomes = state.incomes.filter(function(inc) { return inc.id !== id; });
    saveState();
    renderIncomeList();
    showToast('Income removed');
  }, { once: true });
}

function renderIncomeList() {
  DOM.incomeList.innerHTML = '';

  if (state.incomes.length === 0) {
    DOM.incomeList.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-icon">💰</div>' +
        '<div class="empty-text">No income recorded</div>' +
        '<div class="empty-subtext">Add your first income source above</div>' +
      '</div>';
  } else {
    state.incomes.forEach(function(income) {
      DOM.incomeList.appendChild(createIncomeElement(income));
    });
  }

  var total = state.incomes.reduce(function(sum, inc) { return sum + inc.amount; }, 0);
  DOM.totalIncome.textContent = formatNaira(total);
  DOM.totalIncome.classList.remove('bump');
  void DOM.totalIncome.offsetWidth;
  DOM.totalIncome.classList.add('bump');

  DOM.incomeItemCount.textContent = state.incomes.length + (state.incomes.length === 1 ? ' item' : ' items');
}

function createIncomeElement(income) {
  var li = document.createElement('li');
  li.className = 'expense-item';
  li.dataset.id = income.id;

  var typeLabel = INCOME_TYPE_LABELS[income.type] || income.type;

  li.innerHTML =
    '<div class="expense-info">' +
      '<span class="expense-name" title="' + escapeHtml(income.source) + '">' + escapeHtml(income.source) + '</span>' +
      '<div class="expense-meta">' +
        '<span class="expense-date">' + formatDate(income.createdAt) + '</span>' +
        '<span class="income-type-badge type-' + income.type + '">' + escapeHtml(typeLabel) + '</span>' +
      '</div>' +
    '</div>' +
    '<span class="expense-amount amount-income">' + formatNaira(income.amount) + '</span>' +
    '<button class="btn-remove" title="Remove" aria-label="Remove ' + escapeHtml(income.source) + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<polyline points="3 6 5 6 21 6"></polyline>' +
        '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
        '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
        '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>' +
      '</svg>' +
    '</button>';

  li.querySelector('.btn-remove').addEventListener('click', function() {
    removeIncome(income.id, li);
  });

  return li;
}

// ===== BUDGET =====
function shiftBudgetMonth(delta) {
  var parts = state.budgetMonth.split('-');
  var y = parseInt(parts[0]);
  var m = parseInt(parts[1]) - 1 + delta;
  var d = new Date(y, m, 1);
  state.budgetMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  renderBudget();
}

function saveBudget() {
  var totalLimit = parseFloat(DOM.budgetTotalLimit.value) || 0;
  if (totalLimit <= 0) {
    showToast('Please set a budget limit greater than 0', 'error');
    return;
  }

  if (!state.budgets[state.budgetMonth]) {
    state.budgets[state.budgetMonth] = { totalLimit: 0, categoryLimits: {} };
  }
  state.budgets[state.budgetMonth].totalLimit = totalLimit;

  // Gather per-category inputs
  var catInputs = document.querySelectorAll('.cat-limit-input');
  catInputs.forEach(function(input) {
    var cat = input.dataset.category;
    var val = parseFloat(input.value) || 0;
    state.budgets[state.budgetMonth].categoryLimits[cat] = val;
  });

  saveState();
  renderBudget();
  showToast('Budget saved for ' + monthKeyToLabel(state.budgetMonth));
}

function renderBudget() {
  DOM.budgetMonthLabel.textContent = monthKeyToLabel(state.budgetMonth);
  DOM.budgetOverviewMonth.textContent = monthKeyToLabel(state.budgetMonth);

  var budget = state.budgets[state.budgetMonth] || { totalLimit: 0, categoryLimits: {} };
  DOM.budgetTotalLimit.value = budget.totalLimit || '';

  // Get this month's expenses
  var monthExpenses = getMonthExpenses(state.budgetMonth);
  var totalSpent = monthExpenses.reduce(function(s, e) { return s + e.amount; }, 0);

  // Total progress
  var totalLimit = budget.totalLimit || 0;
  var pct = totalLimit > 0 ? Math.min((totalSpent / totalLimit) * 100, 100) : 0;

  DOM.budgetTotalValues.textContent = formatNairaShort(totalSpent) + ' / ' + formatNairaShort(totalLimit);
  DOM.budgetTotalFill.style.width = pct + '%';
  DOM.budgetTotalFill.className = 'progress-bar-fill ' + getProgressLevel(pct);
  DOM.budgetTotalPct.textContent = Math.round(pct) + '%';
  DOM.budgetTotalPct.style.color = getProgressColor(pct);

  // Category budgets
  DOM.categoryBudgets.innerHTML = '';

  // Calculate spent per category
  var catSpent = {};
  monthExpenses.forEach(function(exp) {
    catSpent[exp.category] = (catSpent[exp.category] || 0) + exp.amount;
  });

  state.categories.forEach(function(cat) {
    if (cat === 'Other' && !catSpent[cat] && !budget.categoryLimits[cat]) return;

    var spent = catSpent[cat] || 0;
    var limit = budget.categoryLimits[cat] || 0;
    var catPct = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
    var color = getColorForCategory(cat);

    var div = document.createElement('div');
    div.className = 'cat-budget-item';
    div.innerHTML =
      '<div class="cat-budget-header">' +
        '<span class="cat-budget-name"><span class="cat-bar-dot" style="background:' + color + '"></span>' + escapeHtml(cat) + '</span>' +
        '<div class="cat-budget-input input-with-prefix">' +
          '<span class="prefix">₦</span>' +
          '<input type="number" class="cat-limit-input" data-category="' + escapeHtml(cat) + '" value="' + (limit || '') + '" placeholder="0" min="0" />' +
        '</div>' +
      '</div>' +
      (limit > 0 ? (
        '<div class="progress-bar-track"><div class="progress-bar-fill ' + getProgressLevel(catPct) + '" style="width:' + catPct + '%"></div></div>' +
        '<div class="cat-budget-values">' +
          '<span class="cat-budget-spent">' + formatNairaShort(spent) + ' / ' + formatNairaShort(limit) + '</span>' +
          '<span class="cat-budget-pct" style="color:' + getProgressColor(catPct) + '">' + Math.round(catPct) + '%</span>' +
        '</div>'
      ) : (
        '<div class="cat-budget-values"><span class="cat-budget-spent">Spent: ' + formatNairaShort(spent) + '</span></div>'
      ));

    DOM.categoryBudgets.appendChild(div);
  });
}

function getProgressLevel(pct) {
  if (pct >= 90) return 'level-danger';
  if (pct >= 70) return 'level-warn';
  return 'level-ok';
}

function getProgressColor(pct) {
  if (pct >= 90) return '#f87171';
  if (pct >= 70) return '#fbbf24';
  return '#34d399';
}

function checkBudgetAlerts(category, addedAmount) {
  var monthKey = getCurrentMonthKey();
  var budget = state.budgets[monthKey];
  if (!budget || !budget.totalLimit) return;

  var monthExpenses = getMonthExpenses(monthKey);
  var totalSpent = monthExpenses.reduce(function(s, e) { return s + e.amount; }, 0);
  var totalPct = (totalSpent / budget.totalLimit) * 100;

  if (totalPct >= 100) {
    showToast('🚨 You\'ve exceeded your monthly budget!', 'error');
  } else if (totalPct >= 80) {
    showToast('⚠️ You\'ve used ' + Math.round(totalPct) + '% of your monthly budget', 'warning');
  }

  // Category alert
  if (budget.categoryLimits && budget.categoryLimits[category]) {
    var catSpent = 0;
    monthExpenses.forEach(function(exp) {
      if (exp.category === category) catSpent += exp.amount;
    });
    var catPct = (catSpent / budget.categoryLimits[category]) * 100;
    if (catPct >= 100) {
      setTimeout(function() {
        showToast('🚨 ' + category + ' budget exceeded!', 'error');
      }, 3200);
    } else if (catPct >= 80) {
      setTimeout(function() {
        showToast('⚠️ ' + Math.round(catPct) + '% of ' + category + ' budget used', 'warning');
      }, 3200);
    }
  }
}

// ===== DASHBOARD =====
function renderDashboard() {
  var monthKey = getCurrentMonthKey();
  var monthExpenses = getMonthExpenses(monthKey);
  var monthIncomes = getMonthIncomes(monthKey);

  var totalIncome = monthIncomes.reduce(function(s, i) { return s + i.amount; }, 0);
  var totalExpenses = monthExpenses.reduce(function(s, e) { return s + e.amount; }, 0);
  var savings = totalIncome - totalExpenses;

  DOM.dashTotalIncome.textContent = formatNaira(totalIncome);
  DOM.dashTotalExpenses.textContent = formatNaira(totalExpenses);
  DOM.dashSavings.textContent = formatNaira(savings);
  DOM.dashSavings.style.color = savings >= 0 ? '#60a5fa' : '#f87171';

  // Budget pct
  var budget = state.budgets[monthKey];
  var budgetPct = 0;
  if (budget && budget.totalLimit > 0) {
    budgetPct = Math.round((totalExpenses / budget.totalLimit) * 100);
  }
  DOM.dashBudgetPct.textContent = budgetPct + '%';
  DOM.dashBudgetPct.style.color = getProgressColor(budgetPct);

  // Top spending categories
  renderDashCategoryBars(monthExpenses);

  // Cash flow chart
  renderCashflowChart();
}

function renderDashCategoryBars(monthExpenses) {
  DOM.dashCategoryBars.innerHTML = '';

  if (monthExpenses.length === 0) {
    DOM.dashCategoryBars.innerHTML = '<div class="empty-state mini"><div class="empty-text">No expense data this month</div></div>';
    return;
  }

  // Aggregate by category
  var catTotals = {};
  monthExpenses.forEach(function(exp) {
    catTotals[exp.category] = (catTotals[exp.category] || 0) + exp.amount;
  });

  // Sort by amount descending
  var sorted = Object.keys(catTotals).sort(function(a, b) { return catTotals[b] - catTotals[a]; });
  var maxAmount = catTotals[sorted[0]] || 1;

  // Show top 5
  sorted.slice(0, 5).forEach(function(cat) {
    var amount = catTotals[cat];
    var pct = (amount / maxAmount) * 100;
    var color = getColorForCategory(cat);

    var div = document.createElement('div');
    div.className = 'cat-bar-item';
    div.innerHTML =
      '<div class="cat-bar-header">' +
        '<span class="cat-bar-name"><span class="cat-bar-dot" style="background:' + color + '"></span>' + escapeHtml(cat) + '</span>' +
        '<span class="cat-bar-amount">' + formatNaira(amount) + '</span>' +
      '</div>' +
      '<div class="cat-bar-track"><div class="cat-bar-fill" style="width:' + pct + '%; background:' + color + '"></div></div>';

    DOM.dashCategoryBars.appendChild(div);
  });
}

function renderCashflowChart() {
  var canvas = DOM.cashflowChart;
  var ctx = canvas.getContext('2d');

  // HiDPI support
  var rect = canvas.parentElement.getBoundingClientRect();
  var dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = 220 * dpr;
  canvas.style.width = rect.width + 'px';
  canvas.style.height = '220px';
  ctx.scale(dpr, dpr);

  var W = rect.width;
  var H = 220;

  // Get last 6 months data
  var months = [];
  var now = new Date();
  for (var i = 5; i >= 0; i--) {
    var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    var label = d.toLocaleDateString('en-NG', { month: 'short' });
    var mExp = getMonthExpenses(key);
    var mInc = getMonthIncomes(key);
    months.push({
      label: label,
      expenses: mExp.reduce(function(s, e) { return s + e.amount; }, 0),
      income: mInc.reduce(function(s, i) { return s + i.amount; }, 0),
    });
  }

  var maxVal = 1;
  months.forEach(function(m) {
    if (m.expenses > maxVal) maxVal = m.expenses;
    if (m.income > maxVal) maxVal = m.income;
  });

  var padL = 50, padR = 20, padT = 25, padB = 35;
  var chartW = W - padL - padR;
  var chartH = H - padT - padB;

  // Clear
  ctx.clearRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (var g = 0; g <= 4; g++) {
    var gy = padT + (chartH / 4) * g;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(W - padR, gy);
    ctx.stroke();

    // Y labels
    var yVal = maxVal - (maxVal / 4) * g;
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(formatNairaShort(yVal), padL - 8, gy + 4);
  }

  // X labels and data points
  var stepX = chartW / Math.max(months.length - 1, 1);
  var incomePoints = [];
  var expensePoints = [];

  months.forEach(function(m, idx) {
    var x = padL + stepX * idx;
    var yInc = padT + chartH - (m.income / maxVal) * chartH;
    var yExp = padT + chartH - (m.expenses / maxVal) * chartH;
    incomePoints.push({ x: x, y: yInc });
    expensePoints.push({ x: x, y: yExp });

    // X label
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.label, x, H - 8);
  });

  // Draw smooth lines
  function drawLine(points, color) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.moveTo(points[0].x, points[0].y);
    for (var i = 1; i < points.length; i++) {
      var xc = (points[i - 1].x + points[i].x) / 2;
      var yc = (points[i - 1].y + points[i].y) / 2;
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.stroke();
  }

  // Fill area under income line
  function drawArea(points, colorTop, colorBot) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (var i = 1; i < points.length; i++) {
      var xc = (points[i - 1].x + points[i].x) / 2;
      var yc = (points[i - 1].y + points[i].y) / 2;
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
    ctx.lineTo(points[points.length - 1].x, padT + chartH);
    ctx.lineTo(points[0].x, padT + chartH);
    ctx.closePath();
    var grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
    grad.addColorStop(0, colorTop);
    grad.addColorStop(1, colorBot);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  drawArea(incomePoints, 'rgba(16, 185, 129, 0.15)', 'rgba(16, 185, 129, 0)');
  drawArea(expensePoints, 'rgba(167, 139, 250, 0.12)', 'rgba(167, 139, 250, 0)');
  drawLine(incomePoints, '#34d399');
  drawLine(expensePoints, '#a78bfa');

  // Draw dots
  function drawDots(points, color) {
    points.forEach(function(p) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#0a0a14';
      ctx.fill();
    });
  }

  drawDots(incomePoints, '#34d399');
  drawDots(expensePoints, '#a78bfa');

  // Legend
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#34d399';
  ctx.fillRect(padL, 6, 10, 3);
  ctx.fillText('Income', padL + 14, 11);
  ctx.fillStyle = '#a78bfa';
  ctx.fillRect(padL + 70, 6, 10, 3);
  ctx.fillText('Expenses', padL + 84, 11);
}

// ===== EVENT LISTENERS =====
function bindEvents() {
  // Tab nav
  DOM.navItems.forEach(function(item) {
    item.addEventListener('click', function() {
      switchTab(item.dataset.tab);
    });
  });

  // Expense
  DOM.btnAddExpense.addEventListener('click', addExpense);
  DOM.expenseAmount.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') addExpense();
  });
  DOM.expenseName.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') DOM.expenseAmount.focus();
  });

  // Category dropdown — open modal on "__custom__"
  DOM.expenseCategory.addEventListener('change', function() {
    if (DOM.expenseCategory.value === '__custom__') {
      openCustomCategoryModal();
    }
  });

  // Income
  DOM.btnAddIncome.addEventListener('click', addIncome);
  DOM.incomeAmount.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') addIncome();
  });
  DOM.incomeSource.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') DOM.incomeAmount.focus();
  });

  // Budget
  DOM.btnSaveBudget.addEventListener('click', saveBudget);
  DOM.btnPrevMonth.addEventListener('click', function() { shiftBudgetMonth(-1); });
  DOM.btnNextMonth.addEventListener('click', function() { shiftBudgetMonth(1); });

  // Modal
  DOM.modalClose.addEventListener('click', closeModal);
  DOM.modalOverlay.addEventListener('click', function(e) {
    if (e.target === DOM.modalOverlay) closeModal();
  });
  DOM.btnSaveCategory.addEventListener('click', addCustomCategory);
  DOM.customCategoryName.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') addCustomCategory();
  });

  // Resize chart
  window.addEventListener('resize', function() {
    var activeTab = document.querySelector('.tab-view.active');
    if (activeTab && activeTab.id === 'tab-dashboard') {
      renderCashflowChart();
    }
  });
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', function() {
  cacheDom();
  loadState();
  populateCategoryDropdown();
  bindEvents();

  // Render default tab (Dashboard)
  renderDashboard();
});
