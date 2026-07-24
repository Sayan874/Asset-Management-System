from datetime import datetime

from pymongo import ReturnDocument
from bson import ObjectId

from app.database import collection_departments, collection_counters



def get_next_sequence(name: str) -> int:
    result = collection_counters.find_one_and_update(
        {"_id": name},
        {"$inc": {"sequence_value": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return result["sequence_value"]


def generate_department_id() -> str:
    year = datetime.now().year
    seq = get_next_sequence("department")
    return f"DEP-{year}-{seq:04d}"


def peek_next_department_id() -> str:
    """Return the upcoming department ID without consuming the sequence."""
    year = datetime.now().year
    doc = collection_counters.find_one({"_id": "department"})
    next_seq = (doc["sequence_value"] if doc else 0) + 1
    return f"DEP-{year}-{next_seq:04d}"


# ---------------------------------------------------------------------------
# Lookup / normalize helpers
# ---------------------------------------------------------------------------

def _normalize_department(department):
    if not department:
        return None
    normalized = dict(department)
    normalized["_id"] = str(normalized.get("_id") or "")
    return normalized


def _department_lookup(department_id: str) -> dict:
    lookups = [{"department_id": department_id}]
    if ObjectId.is_valid(department_id):
        lookups.append({"_id": ObjectId(department_id)})
    return {"$or": lookups}


# ---------------------------------------------------------------------------
# CRUD
# ---------------------------------------------------------------------------

def create_department(department: dict) -> dict:
    data = dict(department)
    # Always generate ID server-side; ignore any client-supplied value
    data["department_id"] = generate_department_id()

    result = collection_departments.insert_one(data)
    return {
        "message": "Department created successfully",
        "id": str(result.inserted_id),
        "department_id": data["department_id"],
    }


def get_all_departments() -> list:
    return [_normalize_department(d) for d in collection_departments.find()]


def get_department(department_id: str) -> dict:
    department = collection_departments.find_one(_department_lookup(department_id))
    if department:
        return _normalize_department(department)
    return {"message": "Department not found"}


def update_department(department_id: str, updated_data: dict) -> dict:
    sanitized_data = dict(updated_data or {})
    sanitized_data.pop("_id", None)
    sanitized_data.pop("id", None)
    sanitized_data.pop("department_id", None)  # ID must never change after creation

    result = collection_departments.update_one(
        _department_lookup(department_id),
        {"$set": sanitized_data},
    )

    if result.matched_count:
        return {"message": "Department updated successfully"}
    return {"message": "Department not found"}


def delete_department(department_id: str) -> dict:
    result = collection_departments.delete_one(_department_lookup(department_id))

    if result.deleted_count:
        # Reset counter if all departments are gone
        if collection_departments.count_documents({}) == 0:
            collection_counters.update_one(
                {"_id": "department"},
                {"$set": {"sequence_value": 0}},
                upsert=True,
            )
        return {"message": "Department deleted successfully"}

    return {"message": "Department not found"}
