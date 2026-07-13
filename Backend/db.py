import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.dirname(__file__)), '.env'))

MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_NAME = os.getenv("MONGODB_NAME", "expense_tracker")

client = MongoClient(MONGODB_URI)
db = client[MONGODB_NAME]

users_collection = db["users"]
income_collection = db["income"]
expense_collection = db["expenses"]
category_collection = db["categories"]
budget_collection = db["budgets"]

def get_collection(name):
    collections = {
        "users": users_collection,
        "income": income_collection,
        "expenses": expense_collection,
        "categories": category_collection,
        "budgets": budget_collection,
    }
    return collections.get(name)
