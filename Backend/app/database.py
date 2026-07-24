from pymongo import MongoClient

# Connect to local MongoDB (the same one Compass is connected to)
client = MongoClient("mongodb://localhost:27017/")

# Database
db = client["asset_management"]

# Collections
collection = db["Assets"]
collection_employees = db["Employees"]
collection_maintenance = db["Maintenance Requests Module"]
collection_departments = db["Departments"]
collection_settings = db["Settings"]
collection_counters = db["counters"]
