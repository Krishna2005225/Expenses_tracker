from django.urls import path
from views import (
    add_user, get_users, get_user, update_user, delete_user, login_user,
    add_income, get_incomes, update_income, delete_income,
    add_expense, get_expenses, update_expense, delete_expense,
    add_category, get_categories, update_category, delete_category,
    add_budget, get_budgets, update_budget, delete_budget,
    dashboard, seed_data
)

urlpatterns = [
    path('users/add/', add_user),
    path('users/', get_users),
    path('users/<str:id>/', get_user),
    path('users/update/<str:id>/', update_user),
    path('users/delete/<str:id>/', delete_user),
    path('login/', login_user),

    path('income/add/', add_income),
    path('income/', get_incomes),
    path('income/update/<str:id>/', update_income),
    path('income/delete/<str:id>/', delete_income),

    path('expenses/add/', add_expense),
    path('expenses/', get_expenses),
    path('expenses/update/<str:id>/', update_expense),
    path('expenses/delete/<str:id>/', delete_expense),

    path('categories/add/', add_category),
    path('categories/', get_categories),
    path('categories/update/<str:id>/', update_category),
    path('categories/delete/<str:id>/', delete_category),

    path('budgets/add/', add_budget),
    path('budgets/', get_budgets),
    path('budgets/update/<str:id>/', update_budget),
    path('budgets/delete/<str:id>/', delete_budget),

    path('dashboard/', dashboard),
    path('seed/', seed_data),
]
