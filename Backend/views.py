import json
from datetime import datetime
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from bson import ObjectId
from db import (
    users_collection, income_collection, expense_collection,
    category_collection, budget_collection
)


def serialize_doc(doc):
    if doc is None:
        return None
    doc["id"] = str(doc.pop("_id"))
    return doc


def parse_json(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return None


# ──────────────────────────── USER MODULE ────────────────────────────
@csrf_exempt
@require_http_methods(["POST"])
def add_user(request):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    required = ["full_name", "email", "password"]
    for field in required:
        if field not in data:
            return JsonResponse({"error": f"{field} is required"}, status=400)
    if users_collection.find_one({"email": data["email"]}):
        return JsonResponse({"error": "Email already registered"}, status=400)
    user = {
        "full_name": data["full_name"],
        "email": data["email"],
        "phone": data.get("phone", ""),
        "password": data["password"],
        "city": data.get("city", ""),
        "created_at": datetime.utcnow().isoformat()
    }
    result = users_collection.insert_one(user)
    user["_id"] = result.inserted_id
    return JsonResponse({"message": "User registered successfully", "user": serialize_doc(user)}, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_users(request):
    users = []
    for u in users_collection.find():
        u.pop("password", None)
        users.append(serialize_doc(u))
    return JsonResponse(users, safe=False)


@csrf_exempt
@require_http_methods(["GET"])
def get_user(request, id):
    try:
        user = users_collection.find_one({"_id": ObjectId(id)})
    except Exception:
        return JsonResponse({"error": "Invalid user ID"}, status=400)
    if not user:
        return JsonResponse({"error": "User not found"}, status=404)
    user.pop("password", None)
    return JsonResponse(serialize_doc(user), safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_user(request, id):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    try:
        result = users_collection.update_one({"_id": ObjectId(id)}, {"$set": data})
    except Exception:
        return JsonResponse({"error": "Invalid user ID"}, status=400)
    if result.matched_count == 0:
        return JsonResponse({"error": "User not found"}, status=404)
    return JsonResponse({"message": "User updated successfully"})


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_user(request, id):
    try:
        result = users_collection.delete_one({"_id": ObjectId(id)})
    except Exception:
        return JsonResponse({"error": "Invalid user ID"}, status=400)
    if result.deleted_count == 0:
        return JsonResponse({"error": "User not found"}, status=404)
    return JsonResponse({"message": "User deleted successfully"})


# ──────────────────────────── LOGIN ────────────────────────────
@csrf_exempt
@require_http_methods(["POST"])
def login_user(request):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    email = data.get("email", "")
    password = data.get("password", "")
    user = users_collection.find_one({"email": email, "password": password})
    if not user:
        return JsonResponse({"error": "Invalid email or password"}, status=401)
    user.pop("password", None)
    return JsonResponse({"message": "Login successful", "user": serialize_doc(user)})


# ──────────────────────────── INCOME MODULE ────────────────────────────
@csrf_exempt
@require_http_methods(["POST"])
def add_income(request):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    required = ["user_name", "source", "amount", "received_date"]
    for field in required:
        if field not in data:
            return JsonResponse({"error": f"{field} is required"}, status=400)
    income = {
        "user_name": data["user_name"],
        "source": data["source"],
        "amount": float(data["amount"]),
        "received_date": data["received_date"],
        "description": data.get("description", ""),
        "created_at": datetime.utcnow().isoformat()
    }
    result = income_collection.insert_one(income)
    income["_id"] = result.inserted_id
    return JsonResponse({"message": "Income added successfully", "income": serialize_doc(income)}, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_incomes(request):
    user_name = request.GET.get("user_name", "")
    query = {}
    if user_name:
        query["user_name"] = user_name
    incomes = [serialize_doc(i) for i in income_collection.find(query).sort("received_date", -1)]
    return JsonResponse(incomes, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_income(request, id):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    try:
        result = income_collection.update_one({"_id": ObjectId(id)}, {"$set": data})
    except Exception:
        return JsonResponse({"error": "Invalid income ID"}, status=400)
    if result.matched_count == 0:
        return JsonResponse({"error": "Income not found"}, status=404)
    return JsonResponse({"message": "Income updated successfully"})


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_income(request, id):
    try:
        result = income_collection.delete_one({"_id": ObjectId(id)})
    except Exception:
        return JsonResponse({"error": "Invalid income ID"}, status=400)
    if result.deleted_count == 0:
        return JsonResponse({"error": "Income not found"}, status=404)
    return JsonResponse({"message": "Income deleted successfully"})


# ──────────────────────────── EXPENSE MODULE ────────────────────────────
@csrf_exempt
@require_http_methods(["POST"])
def add_expense(request):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    required = ["user_name", "category", "amount", "expense_date", "payment_method"]
    for field in required:
        if field not in data:
            return JsonResponse({"error": f"{field} is required"}, status=400)
    expense = {
        "user_name": data["user_name"],
        "category": data["category"],
        "amount": float(data["amount"]),
        "expense_date": data["expense_date"],
        "payment_method": data["payment_method"],
        "description": data.get("description", ""),
        "created_at": datetime.utcnow().isoformat()
    }
    result = expense_collection.insert_one(expense)
    expense["_id"] = result.inserted_id
    return JsonResponse({"message": "Expense added successfully", "expense": serialize_doc(expense)}, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_expenses(request):
    user_name = request.GET.get("user_name", "")
    category = request.GET.get("category", "")
    query = {}
    if user_name:
        query["user_name"] = user_name
    if category:
        query["category"] = category
    expenses = [serialize_doc(e) for e in expense_collection.find(query).sort("expense_date", -1)]
    return JsonResponse(expenses, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_expense(request, id):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    try:
        result = expense_collection.update_one({"_id": ObjectId(id)}, {"$set": data})
    except Exception:
        return JsonResponse({"error": "Invalid expense ID"}, status=400)
    if result.matched_count == 0:
        return JsonResponse({"error": "Expense not found"}, status=404)
    return JsonResponse({"message": "Expense updated successfully"})


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_expense(request, id):
    try:
        result = expense_collection.delete_one({"_id": ObjectId(id)})
    except Exception:
        return JsonResponse({"error": "Invalid expense ID"}, status=400)
    if result.deleted_count == 0:
        return JsonResponse({"error": "Expense not found"}, status=404)
    return JsonResponse({"message": "Expense deleted successfully"})


# ──────────────────────────── CATEGORY MODULE ────────────────────────────
@csrf_exempt
@require_http_methods(["POST"])
def add_category(request):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    required = ["category_name"]
    for field in required:
        if field not in data:
            return JsonResponse({"error": f"{field} is required"}, status=400)
    if category_collection.find_one({"category_name": data["category_name"]}):
        return JsonResponse({"error": "Category already exists"}, status=400)
    cat = {
        "category_name": data["category_name"],
        "monthly_limit": float(data.get("monthly_limit", 0)),
        "description": data.get("description", ""),
        "created_at": datetime.utcnow().isoformat()
    }
    result = category_collection.insert_one(cat)
    cat["_id"] = result.inserted_id
    return JsonResponse({"message": "Category added successfully", "category": serialize_doc(cat)}, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_categories(request):
    cats = [serialize_doc(c) for c in category_collection.find()]
    return JsonResponse(cats, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_category(request, id):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    try:
        result = category_collection.update_one({"_id": ObjectId(id)}, {"$set": data})
    except Exception:
        return JsonResponse({"error": "Invalid category ID"}, status=400)
    if result.matched_count == 0:
        return JsonResponse({"error": "Category not found"}, status=404)
    return JsonResponse({"message": "Category updated successfully"})


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_category(request, id):
    try:
        result = category_collection.delete_one({"_id": ObjectId(id)})
    except Exception:
        return JsonResponse({"error": "Invalid category ID"}, status=400)
    if result.deleted_count == 0:
        return JsonResponse({"error": "Category not found"}, status=404)
    return JsonResponse({"message": "Category deleted successfully"})


# ──────────────────────────── BUDGET MODULE ────────────────────────────
@csrf_exempt
@require_http_methods(["POST"])
def add_budget(request):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    required = ["user_name", "month", "total_income", "total_expense"]
    for field in required:
        if field not in data:
            return JsonResponse({"error": f"{field} is required"}, status=400)
    total_income = float(data["total_income"])
    total_expense = float(data["total_expense"])
    savings = total_income - total_expense
    budget_status = "Under Budget" if savings >= 0 else "Over Budget"
    budget = {
        "user_name": data["user_name"],
        "month": data["month"],
        "total_income": total_income,
        "total_expense": total_expense,
        "savings": savings,
        "budget_status": data.get("budget_status", budget_status),
        "created_at": datetime.utcnow().isoformat()
    }
    result = budget_collection.insert_one(budget)
    budget["_id"] = result.inserted_id
    return JsonResponse({"message": "Budget added successfully", "budget": serialize_doc(budget)}, status=201)


@csrf_exempt
@require_http_methods(["GET"])
def get_budgets(request):
    user_name = request.GET.get("user_name", "")
    query = {}
    if user_name:
        query["user_name"] = user_name
    budgets = [serialize_doc(b) for b in budget_collection.find(query).sort("month", -1)]
    return JsonResponse(budgets, safe=False)


@csrf_exempt
@require_http_methods(["PUT"])
def update_budget(request, id):
    data = parse_json(request)
    if not data:
        return JsonResponse({"error": "Invalid JSON"}, status=400)
    try:
        result = budget_collection.update_one({"_id": ObjectId(id)}, {"$set": data})
    except Exception:
        return JsonResponse({"error": "Invalid budget ID"}, status=400)
    if result.matched_count == 0:
        return JsonResponse({"error": "Budget not found"}, status=404)
    return JsonResponse({"message": "Budget updated successfully"})


@csrf_exempt
@require_http_methods(["DELETE"])
def delete_budget(request, id):
    try:
        result = budget_collection.delete_one({"_id": ObjectId(id)})
    except Exception:
        return JsonResponse({"error": "Invalid budget ID"}, status=400)
    if result.deleted_count == 0:
        return JsonResponse({"error": "Budget not found"}, status=404)
    return JsonResponse({"message": "Budget deleted successfully"})


# ──────────────────────────── DASHBOARD ────────────────────────────
@csrf_exempt
@require_http_methods(["GET"])
def dashboard(request):
    user_name = request.GET.get("user_name", "")
    query = {}
    if user_name:
        query["user_name"] = user_name

    incomes = list(income_collection.find(query))
    expenses = list(expense_collection.find(query))

    total_income = sum(i.get("amount", 0) for i in incomes)
    total_expense = sum(e.get("amount", 0) for e in expenses)
    total_savings = total_income - total_expense

    category_map = {}
    for e in expenses:
        cat = e.get("category", "Other")
        category_map[cat] = category_map.get(cat, 0) + e.get("amount", 0)

    recent_transactions = []
    for i in incomes[-5:]:
        recent_transactions.append({
            "type": "income",
            "description": i.get("source", ""),
            "amount": i.get("amount", 0),
            "date": i.get("received_date", "")
        })
    for e in expenses[-5:]:
        recent_transactions.append({
            "type": "expense",
            "description": e.get("description", ""),
            "amount": e.get("amount", 0),
            "date": e.get("expense_date", "")
        })
    recent_transactions.sort(key=lambda x: x["date"], reverse=True)

    return JsonResponse({
        "total_income": total_income,
        "total_expenses": total_expense,
        "total_savings": total_savings,
        "category_breakdown": category_map,
        "recent_transactions": recent_transactions[:10]
    })


# ──────────────────────────── SEED DATA ────────────────────────────
@csrf_exempt
@require_http_methods(["POST"])
def seed_data(request):
    if users_collection.count_documents({}) > 0:
        return JsonResponse({"message": "Data already exists"})

    user_data = {
        "full_name": "Rahul Sharma",
        "email": "rahul@gmail.com",
        "phone": "9876543210",
        "password": "rahul123",
        "city": "Hyderabad",
        "created_at": datetime.utcnow().isoformat()
    }
    user_result = users_collection.insert_one(user_data)
    user_name = "Rahul Sharma"

    income_data = {
        "user_name": user_name,
        "source": "Salary",
        "amount": 60000,
        "received_date": "2026-07-01",
        "description": "Monthly Salary",
        "created_at": datetime.utcnow().isoformat()
    }
    income_collection.insert_one(income_data)

    expenses = [
        {"user_name": user_name, "category": "Food", "amount": 450, "expense_date": "2026-07-05", "payment_method": "UPI", "description": "Lunch at Restaurant", "created_at": datetime.utcnow().isoformat()},
        {"user_name": user_name, "category": "Food", "amount": 280, "expense_date": "2026-07-06", "payment_method": "Cash", "description": "Groceries", "created_at": datetime.utcnow().isoformat()},
        {"user_name": user_name, "category": "Travel", "amount": 1500, "expense_date": "2026-07-03", "payment_method": "UPI", "description": "Uber rides", "created_at": datetime.utcnow().isoformat()},
        {"user_name": user_name, "category": "Shopping", "amount": 3500, "expense_date": "2026-07-07", "payment_method": "Credit Card", "description": "New shirt and shoes", "created_at": datetime.utcnow().isoformat()},
        {"user_name": user_name, "category": "Rent", "amount": 15000, "expense_date": "2026-07-01", "payment_method": "Net Banking", "description": "Monthly House Rent", "created_at": datetime.utcnow().isoformat()},
        {"user_name": user_name, "category": "Utilities", "amount": 2000, "expense_date": "2026-07-04", "payment_method": "UPI", "description": "Electricity Bill", "created_at": datetime.utcnow().isoformat()},
        {"user_name": user_name, "category": "Entertainment", "amount": 800, "expense_date": "2026-07-08", "payment_method": "Debit Card", "description": "Movie tickets", "created_at": datetime.utcnow().isoformat()},
    ]
    expense_collection.insert_many(expenses)

    categories = [
        {"category_name": "Food", "monthly_limit": 8000, "description": "Daily meals and dining", "created_at": datetime.utcnow().isoformat()},
        {"category_name": "Travel", "monthly_limit": 5000, "description": "Commute and travel expenses", "created_at": datetime.utcnow().isoformat()},
        {"category_name": "Shopping", "monthly_limit": 10000, "description": "Clothing and accessories", "created_at": datetime.utcnow().isoformat()},
        {"category_name": "Rent", "monthly_limit": 16000, "description": "House rent", "created_at": datetime.utcnow().isoformat()},
        {"category_name": "Utilities", "monthly_limit": 5000, "description": "Electricity, water, internet", "created_at": datetime.utcnow().isoformat()},
        {"category_name": "Entertainment", "monthly_limit": 3000, "description": "Movies, games, events", "created_at": datetime.utcnow().isoformat()},
    ]
    category_collection.insert_many(categories)

    budget = {
        "user_name": user_name,
        "month": "July 2026",
        "total_income": 60000,
        "total_expense": 23530,
        "savings": 36470,
        "budget_status": "Under Budget",
        "created_at": datetime.utcnow().isoformat()
    }
    budget_collection.insert_one(budget)

    return JsonResponse({"message": "Sample data seeded successfully"})
