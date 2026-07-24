from pymongo import MongoClient

try:
    client = MongoClient("mongodb://localhost:27017/")

    # Test connection
    client.admin.command("ping")

    print("✅ MongoDB Connected Successfully!")

    db = client["asset_management"]

    print("Database:", db.name)

except Exception as e:
    print("❌ Connection Error:")
    print(e)