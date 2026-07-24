from datetime import datetime

from pymongo import ReturnDocument
from bson import ObjectId

from app.database import db, collection_counters

employees = db["Employees"]




def get_next_sequence(name: str) -> int:
    """
    Atomically increment and return the next sequence value for `name`.
    Creates the counter document with sequence_value=1 if it doesn't exist.
    """
    result = collection_counters.find_one_and_update(
        {"_id": name},
        {"$inc": {"sequence_value": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return result["sequence_value"]


def generate_employee_id() -> str:
    """Return a unique Employee ID in the format EMP-YYYY-NNNN."""
    year = datetime.now().year
    seq = get_next_sequence("employee")
    return f"EMP-{year}-{seq:04d}"



def _employee_lookup(employee_id: str) -> dict:
    lookups = [{"employee_id": employee_id}]
    if ObjectId.is_valid(employee_id):
        lookups.append({"_id": ObjectId(employee_id)})
    return {"$or": lookups}



def create_employee(employee: dict) -> dict:
    """Insert a new employee document, auto-generating the employee_id."""
    data = dict(employee)

    # Always generate a fresh ID server-side; ignore any client-supplied value
    data["employee_id"] = generate_employee_id()

    result = employees.insert_one(data)
    return {
        "message": "Employee created successfully",
        "id": str(result.inserted_id),
        "employee_id": data["employee_id"],
    }



def get_all_employees() -> list:
    employee_list = []
    for employee in employees.find():
        employee["_id"] = str(employee["_id"])
        employee_list.append(employee)
    return employee_list



def get_employee(employee_id: str) -> dict:
    employee = employees.find_one(_employee_lookup(employee_id))
    if employee:
        employee["_id"] = str(employee["_id"])
        return employee
    return {"message": "Employee not found"}



def update_employee(employee_id: str, updated_data: dict) -> dict:
    sanitized_data = dict(updated_data or {})
    # Protect immutable fields
    sanitized_data.pop("_id", None)
    sanitized_data.pop("id", None)
    sanitized_data.pop("employee_id", None)   # ID must never change after creation

    result = employees.update_one(
        _employee_lookup(employee_id),
        {"$set": sanitized_data},
    )

    if result.matched_count:
        return {"message": "Employee updated successfully"}
    return {"message": "Employee not found"}



def delete_employee(employee_id: str) -> dict:
    result = employees.delete_one(_employee_lookup(employee_id))
    if result.deleted_count:
        return {"message": "Employee deleted successfully"}
    return {"message": "Employee not found"}
