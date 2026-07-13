const API = "http://127.0.0.1:8000";

function getStoredUser() {
  try {
    const u = localStorage.getItem("expenseTrackerUser");
    return u ? JSON.parse(u) : null;
  } catch { return null; }
}

function setStoredUser(user) {
  localStorage.setItem("expenseTrackerUser", JSON.stringify(user));
}

function clearStoredUser() {
  localStorage.removeItem("expenseTrackerUser");
}

function updateNav() {
  const user = getStoredUser();
  const greeting = document.getElementById("userGreeting");
  const authBtn = document.getElementById("authBtn");
  if (greeting) greeting.textContent = user ? `Hi, ${user.full_name}` : "";
  if (authBtn) {
    if (user) {
      authBtn.textContent = "Logout";
      authBtn.onclick = () => { clearStoredUser(); window.location.href = "index.html"; };
    } else {
      authBtn.textContent = "Login";
      authBtn.onclick = () => handleAuth();
    }
  }
}

function handleAuth() {
  const user = getStoredUser();
  if (user) {
    clearStoredUser();
    window.location.href = "index.html";
  } else {
    window.location.href = "login.html";
  }
}

function toggleNav() {
  document.getElementById("navLinks").classList.toggle("open");
}

function togglePasswordVisibility() {
  const input = document.querySelector(".password-input input");
  const icon = document.querySelector(".toggle-password i");
  if (input.type === "password") {
    input.type = "text";
    icon.classList.replace("fa-eye", "fa-eye-slash");
  } else {
    input.type = "password";
    icon.classList.replace("fa-eye-slash", "fa-eye");
  }
}

function showToast(message, type = "success") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const iconMap = { success: "fa-check-circle", error: "fa-exclamation-circle", info: "fa-info-circle" };
  toast.innerHTML = `<i class="fas ${iconMap[type] || iconMap.info}"></i> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = "slideOut .3s ease forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function openModal(id) {
  document.getElementById(id).classList.add("active");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("active");
}

function formatCurrency(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}

function formatDate(d) {
  if (!d) return "-";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// ─── LOGIN ───
async function handleLogin(e) {
  e.preventDefault();
  const errEl = document.getElementById("authError");
  errEl.style.display = "none";
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  try {
    const res = await fetch(`${API}/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
      setStoredUser(data.user);
      showToast("Login successful!");
      setTimeout(() => window.location.href = "dashboard.html", 500);
    } else {
      errEl.textContent = data.error || "Login failed";
      errEl.style.display = "block";
    }
  } catch (err) {
    errEl.textContent = "Server error. Is the backend running?";
    errEl.style.display = "block";
  }
}

// ─── REGISTER ───
async function handleRegister(e) {
  e.preventDefault();
  const errEl = document.getElementById("authError");
  errEl.style.display = "none";
  const payload = {
    full_name: document.getElementById("full_name").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    city: document.getElementById("city").value.trim(),
    password: document.getElementById("password").value
  };
  try {
    const res = await fetch(`${API}/users/add/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) {
      showToast("Registration successful! Please login.");
      setTimeout(() => window.location.href = "login.html", 800);
    } else {
      errEl.textContent = data.error || "Registration failed";
      errEl.style.display = "block";
    }
  } catch (err) {
    errEl.textContent = "Server error. Is the backend running?";
    errEl.style.display = "block";
  }
}

// ─── DASHBOARD ───
async function loadDashboard() {
  const user = getStoredUser();
  const q = user ? `?user_name=${encodeURIComponent(user.full_name)}` : "";
  try {
    const res = await fetch(`${API}/dashboard/${q}`);
    const data = await res.json();
    document.getElementById("totalIncome").textContent = formatCurrency(data.total_income);
    document.getElementById("totalExpenses").textContent = formatCurrency(data.total_expenses);
    document.getElementById("totalSavings").textContent = formatCurrency(data.total_savings);

    // Category Chart
    const chartEl = document.getElementById("categoryChart");
    if (chartEl) {
      const cats = data.category_breakdown || {};
      const entries = Object.entries(cats);
      if (entries.length === 0) {
        chartEl.innerHTML = '<p class="text-muted">No expense data yet.</p>';
      } else {
        const max = Math.max(...entries.map(e => e[1]), 1);
        const colors = ["#6366f1", "#ec4899", "#10b981", "#f59e0b", "#3b82f6", "#ef4444", "#8b5cf6", "#06b6d4"];
        chartEl.innerHTML = entries.map(([name, val], i) => `
          <div class="chart-bar-container">
            <div class="chart-bar-label"><span>${name}</span><span>${formatCurrency(val)}</span></div>
            <div class="chart-bar-track">
              <div class="chart-bar-fill" style="width:${(val / max * 100)}%;background:${colors[i % colors.length]}">${formatCurrency(val)}</div>
            </div>
          </div>
        `).join("");
      }
    }

    // Recent Transactions
    const txEl = document.getElementById("recentTransactions");
    if (txEl) {
      const txns = data.recent_transactions || [];
      if (txns.length === 0) {
        txEl.innerHTML = '<p class="text-muted">No transactions yet.</p>';
      } else {
        txEl.innerHTML = txns.map(t => `
          <div class="transaction-item">
            <div class="transaction-icon ${t.type}">
              <i class="fas ${t.type === 'income' ? 'fa-arrow-down' : 'fa-arrow-up'}"></i>
            </div>
            <div class="transaction-info">
              <strong>${t.description || t.type}</strong>
              <small>${formatDate(t.date)}</small>
            </div>
            <span class="transaction-amount ${t.type}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</span>
          </div>
        `).join("");
      }
    }
  } catch (err) {
    showToast("Failed to load dashboard data", "error");
  }
}

// ─── INCOME ───
let allIncomes = [];

async function loadIncomes() {
  const user = getStoredUser();
  const q = user ? `?user_name=${encodeURIComponent(user.full_name)}` : "";
  try {
    const res = await fetch(`${API}/income/${q}`);
    allIncomes = await res.json();
    renderIncomes(allIncomes);
  } catch { showToast("Failed to load incomes", "error"); }
}

function renderIncomes(list) {
  const tbody = document.getElementById("incomeTableBody");
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="5" class="text-muted">No income records found.</td></tr>'; return; }
  tbody.innerHTML = list.map(i => `
    <tr>
      <td><strong>${i.source}</strong></td>
      <td><span style="color:var(--success);font-weight:700">${formatCurrency(i.amount)}</span></td>
      <td>${formatDate(i.received_date)}</td>
      <td>${i.description || "-"}</td>
      <td class="actions">
        <button class="btn btn-warning btn-icon" title="Edit" onclick="editIncome('${i.id}')"><i class="fas fa-pen"></i></button>
        <button class="btn btn-danger btn-icon" title="Delete" onclick="deleteIncome('${i.id}')"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join("");
}

async function handleIncomeSubmit(e) {
  e.preventDefault();
  const user = getStoredUser();
  if (!user) { showToast("Please login first", "error"); return; }
  const editId = document.getElementById("incomeEditId").value;
  const payload = {
    user_name: user.full_name,
    source: document.getElementById("incomeSource").value,
    amount: parseFloat(document.getElementById("incomeAmount").value),
    received_date: document.getElementById("incomeDate").value,
    description: document.getElementById("incomeDesc").value
  };
  try {
    const url = editId ? `${API}/income/update/${editId}/` : `${API}/income/add/`;
    const method = editId ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (res.ok) {
      showToast(editId ? "Income updated!" : "Income added!");
      closeModal("incomeModal");
      document.getElementById("incomeForm").reset();
      document.getElementById("incomeEditId").value = "";
      loadIncomes();
    } else { showToast(data.error || "Failed", "error"); }
  } catch { showToast("Server error", "error"); }
}

function editIncome(id) {
  const inc = allIncomes.find(i => i.id === id);
  if (!inc) return;
  document.getElementById("incomeSource").value = inc.source;
  document.getElementById("incomeAmount").value = inc.amount;
  document.getElementById("incomeDate").value = inc.received_date;
  document.getElementById("incomeDesc").value = inc.description || "";
  document.getElementById("incomeEditId").value = id;
  openModal("incomeModal");
}

async function deleteIncome(id) {
  if (!confirm("Delete this income record?")) return;
  try {
    const res = await fetch(`${API}/income/delete/${id}/`, { method: "DELETE" });
    if (res.ok) { showToast("Income deleted!"); loadIncomes(); }
    else { showToast("Failed to delete", "error"); }
  } catch { showToast("Server error", "error"); }
}

// ─── EXPENSES ───
let allExpenses = [];

async function loadExpenses() {
  const user = getStoredUser();
  const q = user ? `?user_name=${encodeURIComponent(user.full_name)}` : "";
  try {
    const [expRes, catRes] = await Promise.all([
      fetch(`${API}/expenses/${q}`),
      fetch(`${API}/categories/`)
    ]);
    allExpenses = await expRes.json();
    const cats = await catRes.json();

    // Populate filter dropdown
    const filterSel = document.getElementById("categoryFilter");
    const expSel = document.getElementById("expenseCategory");
    if (filterSel && cats.length) {
      cats.forEach(c => {
        const opt = new Option(c.category_name, c.category_name);
        filterSel.add(opt);
      });
    }
    if (expSel && cats.length) {
      cats.forEach(c => {
        const opt = new Option(c.category_name, c.category_name);
        expSel.add(opt);
      });
    }
    renderExpenses(allExpenses);
  } catch { showToast("Failed to load expenses", "error"); }
}

function renderExpenses(list) {
  const tbody = document.getElementById("expenseTableBody");
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="6" class="text-muted">No expenses found.</td></tr>'; return; }
  tbody.innerHTML = list.map(e => `
    <tr>
      <td><span class="badge badge-info">${e.category}</span></td>
      <td><span style="color:var(--danger);font-weight:700">${formatCurrency(e.amount)}</span></td>
      <td>${formatDate(e.expense_date)}</td>
      <td><span class="badge badge-warning">${e.payment_method}</span></td>
      <td>${e.description || "-"}</td>
      <td class="actions">
        <button class="btn btn-warning btn-icon" title="Edit" onclick="editExpense('${e.id}')"><i class="fas fa-pen"></i></button>
        <button class="btn btn-danger btn-icon" title="Delete" onclick="deleteExpense('${e.id}')"><i class="fas fa-trash"></i></button>
      </td>
    </tr>
  `).join("");
}

function filterExpenses() {
  const cat = document.getElementById("categoryFilter").value;
  const filtered = cat ? allExpenses.filter(e => e.category === cat) : allExpenses;
  renderExpenses(filtered);
}

async function handleExpenseSubmit(e) {
  e.preventDefault();
  const user = getStoredUser();
  if (!user) { showToast("Please login first", "error"); return; }
  const editId = document.getElementById("expenseEditId").value;
  const payload = {
    user_name: user.full_name,
    category: document.getElementById("expenseCategory").value,
    amount: parseFloat(document.getElementById("expenseAmount").value),
    expense_date: document.getElementById("expenseDate").value,
    payment_method: document.getElementById("expensePayment").value,
    description: document.getElementById("expenseDesc").value
  };
  try {
    const url = editId ? `${API}/expenses/update/${editId}/` : `${API}/expenses/add/`;
    const method = editId ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (res.ok) {
      showToast(editId ? "Expense updated!" : "Expense added!");
      closeModal("expenseModal");
      document.getElementById("expenseForm").reset();
      document.getElementById("expenseEditId").value = "";
      loadExpenses();
    } else { showToast(data.error || "Failed", "error"); }
  } catch { showToast("Server error", "error"); }
}

function editExpense(id) {
  const exp = allExpenses.find(e => e.id === id);
  if (!exp) return;
  document.getElementById("expenseCategory").value = exp.category;
  document.getElementById("expenseAmount").value = exp.amount;
  document.getElementById("expenseDate").value = exp.expense_date;
  document.getElementById("expensePayment").value = exp.payment_method;
  document.getElementById("expenseDesc").value = exp.description || "";
  document.getElementById("expenseEditId").value = id;
  openModal("expenseModal");
}

async function deleteExpense(id) {
  if (!confirm("Delete this expense?")) return;
  try {
    const res = await fetch(`${API}/expenses/delete/${id}/`, { method: "DELETE" });
    if (res.ok) { showToast("Expense deleted!"); loadExpenses(); }
    else { showToast("Failed to delete", "error"); }
  } catch { showToast("Server error", "error"); }
}

// ─── CATEGORIES ───
let allCategories = [];

const catIcons = {
  "Food": "fa-utensils", "Travel": "fa-plane", "Shopping": "fa-shopping-bag",
  "Rent": "fa-home", "Utilities": "fa-bolt", "Entertainment": "fa-film",
  "Health": "fa-heartbeat", "Education": "fa-graduation-cap", "Other": "fa-ellipsis-h"
};
const catColors = [
  "linear-gradient(135deg,#6366f1,#818cf8)", "linear-gradient(135deg,#ec4899,#f472b6)",
  "linear-gradient(135deg,#10b981,#34d399)", "linear-gradient(135deg,#f59e0b,#fbbf24)",
  "linear-gradient(135deg,#3b82f6,#60a5fa)", "linear-gradient(135deg,#ef4444,#f87171)",
  "linear-gradient(135deg,#8b5cf6,#a78bfa)", "linear-gradient(135deg,#06b6d4,#22d3ee)"
];

async function loadCategories() {
  try {
    const res = await fetch(`${API}/categories/`);
    allCategories = await res.json();
    renderCategories(allCategories);
  } catch { showToast("Failed to load categories", "error"); }
}

function renderCategories(list) {
  const grid = document.getElementById("categoriesGrid");
  if (!list.length) { grid.innerHTML = '<p class="text-muted">No categories yet. Create one!</p>'; return; }
  grid.innerHTML = list.map((c, idx) => {
    const icon = catIcons[c.category_name] || "fa-tag";
    const color = catColors[idx % catColors.length];
    return `
    <div class="category-card">
      <div class="category-card-header">
        <span class="category-card-name"><i class="fas ${icon}"></i> ${c.category_name}</span>
      </div>
      <p>${c.description || "No description"}</p>
      <div class="category-limit">
        <span>Monthly Limit</span>
        <strong>${formatCurrency(c.monthly_limit)}</strong>
      </div>
      <div class="category-limit-bar">
        <div class="category-limit-fill" style="width:100%;background:${color}"></div>
      </div>
      <div class="category-card-actions">
        <button class="btn btn-warning btn-sm" onclick="editCategory('${c.id}')"><i class="fas fa-pen"></i> Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCategory('${c.id}')"><i class="fas fa-trash"></i> Delete</button>
      </div>
    </div>`;
  }).join("");
}

async function handleCategorySubmit(e) {
  e.preventDefault();
  const editId = document.getElementById("categoryEditId").value;
  const payload = {
    category_name: document.getElementById("categoryName").value.trim(),
    monthly_limit: parseFloat(document.getElementById("categoryLimit").value),
    description: document.getElementById("categoryDesc").value.trim()
  };
  try {
    const url = editId ? `${API}/categories/update/${editId}/` : `${API}/categories/add/`;
    const method = editId ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (res.ok) {
      showToast(editId ? "Category updated!" : "Category added!");
      closeModal("categoryModal");
      document.getElementById("categoryForm").reset();
      document.getElementById("categoryEditId").value = "";
      loadCategories();
    } else { showToast(data.error || "Failed", "error"); }
  } catch { showToast("Server error", "error"); }
}

function editCategory(id) {
  const cat = allCategories.find(c => c.id === id);
  if (!cat) return;
  document.getElementById("categoryName").value = cat.category_name;
  document.getElementById("categoryLimit").value = cat.monthly_limit;
  document.getElementById("categoryDesc").value = cat.description || "";
  document.getElementById("categoryEditId").value = id;
  openModal("categoryModal");
}

async function deleteCategory(id) {
  if (!confirm("Delete this category?")) return;
  try {
    const res = await fetch(`${API}/categories/delete/${id}/`, { method: "DELETE" });
    if (res.ok) { showToast("Category deleted!"); loadCategories(); }
    else { showToast("Failed to delete", "error"); }
  } catch { showToast("Server error", "error"); }
}

// ─── BUDGETS ───
let allBudgets = [];

async function loadBudgets() {
  const user = getStoredUser();
  const q = user ? `?user_name=${encodeURIComponent(user.full_name)}` : "";
  try {
    const res = await fetch(`${API}/budgets/${q}`);
    allBudgets = await res.json();
    renderBudgetSummary(allBudgets);
    renderBudgets(allBudgets);
  } catch { showToast("Failed to load budgets", "error"); }
}

function renderBudgetSummary(list) {
  const el = document.getElementById("budgetSummary");
  if (!el) return;
  const totalIncome = list.reduce((s, b) => s + b.total_income, 0);
  const totalExpense = list.reduce((s, b) => s + b.total_expense, 0);
  const totalSavings = totalIncome - totalExpense;
  const latest = list[0];
  el.innerHTML = `
    <div class="budget-stat">
      <div class="icon" style="background:linear-gradient(135deg,#10b981,#34d399)"><i class="fas fa-arrow-down"></i></div>
      <span class="value" style="color:var(--success)">${formatCurrency(totalIncome)}</span>
      <span class="label">Total Income</span>
    </div>
    <div class="budget-stat">
      <div class="icon" style="background:linear-gradient(135deg,#ef4444,#f87171)"><i class="fas fa-arrow-up"></i></div>
      <span class="value" style="color:var(--danger)">${formatCurrency(totalExpense)}</span>
      <span class="label">Total Expenses</span>
    </div>
    <div class="budget-stat">
      <div class="icon" style="background:linear-gradient(135deg,#6366f1,#818cf8)"><i class="fas fa-piggy-bank"></i></div>
      <span class="value" style="color:var(--primary)">${formatCurrency(totalSavings)}</span>
      <span class="label">Total Savings</span>
    </div>
    <div class="budget-stat">
      <div class="icon" style="background:linear-gradient(135deg,${latest && latest.budget_status === 'Over Budget' ? '#ef4444,#f87171' : '#10b981,#34d399'})"><i class="fas ${latest && latest.budget_status === 'Over Budget' ? 'fa-exclamation-triangle' : 'fa-check-circle'}"></i></div>
      <span class="value" style="color:${latest && latest.budget_status === 'Over Budget' ? 'var(--danger)' : 'var(--success)'}">${latest ? latest.budget_status : "-"}</span>
      <span class="label">Budget Status</span>
    </div>
  `;
}

function renderBudgets(list) {
  const tbody = document.getElementById("budgetTableBody");
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="6" class="text-muted">No budget records found.</td></tr>'; return; }
  tbody.innerHTML = list.map(b => {
    const isOver = b.budget_status === "Over Budget";
    return `
    <tr>
      <td><strong>${b.month}</strong></td>
      <td><span style="color:var(--success)">${formatCurrency(b.total_income)}</span></td>
      <td><span style="color:var(--danger)">${formatCurrency(b.total_expense)}</span></td>
      <td><strong>${formatCurrency(b.savings)}</strong></td>
      <td><span class="badge ${isOver ? 'badge-danger' : 'badge-success'}">${b.budget_status}</span></td>
      <td class="actions">
        <button class="btn btn-warning btn-icon" title="Edit" onclick="editBudget('${b.id}')"><i class="fas fa-pen"></i></button>
        <button class="btn btn-danger btn-icon" title="Delete" onclick="deleteBudget('${b.id}')"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`;
  }).join("");
}

async function handleBudgetSubmit(e) {
  e.preventDefault();
  const user = getStoredUser();
  if (!user) { showToast("Please login first", "error"); return; }
  const editId = document.getElementById("budgetEditId").value;
  const income = parseFloat(document.getElementById("budgetIncome").value);
  const expense = parseFloat(document.getElementById("budgetExpense").value);
  const payload = {
    user_name: user.full_name,
    month: document.getElementById("budgetMonth").value,
    total_income: income,
    total_expense: expense,
    savings: income - expense,
    budget_status: income >= expense ? "Under Budget" : "Over Budget"
  };
  try {
    const url = editId ? `${API}/budgets/update/${editId}/` : `${API}/budgets/add/`;
    const method = editId ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (res.ok) {
      showToast(editId ? "Budget updated!" : "Budget added!");
      closeModal("budgetModal");
      document.getElementById("budgetForm").reset();
      document.getElementById("budgetEditId").value = "";
      loadBudgets();
    } else { showToast(data.error || "Failed", "error"); }
  } catch { showToast("Server error", "error"); }
}

function editBudget(id) {
  const b = allBudgets.find(x => x.id === id);
  if (!b) return;
  document.getElementById("budgetMonth").value = b.month;
  document.getElementById("budgetIncome").value = b.total_income;
  document.getElementById("budgetExpense").value = b.total_expense;
  document.getElementById("budgetEditId").value = id;
  openModal("budgetModal");
}

async function deleteBudget(id) {
  if (!confirm("Delete this budget record?")) return;
  try {
    const res = await fetch(`${API}/budgets/delete/${id}/`, { method: "DELETE" });
    if (res.ok) { showToast("Budget deleted!"); loadBudgets(); }
    else { showToast("Failed to delete", "error"); }
  } catch { showToast("Server error", "error"); }
}

// ─── INIT ───
document.addEventListener("DOMContentLoaded", updateNav);

// Close modals on overlay click
document.addEventListener("click", function(e) {
  if (e.target.classList.contains("modal-overlay")) {
    e.target.classList.remove("active");
  }
});
