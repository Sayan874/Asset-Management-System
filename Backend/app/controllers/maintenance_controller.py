from datetime import datetime

from pymongo import ReturnDocument
from bson import ObjectId

from app.database import collection_maintenance, collection_counters



def get_next_sequence(name: str) -> int:
    result = collection_counters.find_one_and_update(
        {"_id": name},
        {"$inc": {"sequence_value": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return result["sequence_value"]


def generate_request_id() -> str:
    year = datetime.now().year
    seq = get_next_sequence("maintenance")
    return f"MNT-{year}-{seq:04d}"


def peek_next_request_id() -> str:
    """Return the upcoming request ID without consuming the sequence."""
    year = datetime.now().year
    doc = collection_counters.find_one({"_id": "maintenance"})
    next_seq = (doc["sequence_value"] if doc else 0) + 1
    return f"MNT-{year}-{next_seq:04d}"


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _normalize_request(request):
    if not request:
        return None
    normalized = dict(request)
    normalized["_id"] = str(normalized.get("_id") or "")
    return normalized


def _maintenance_lookup(request_id: str) -> dict:
    lookups = [{"request_id": request_id}]
    if ObjectId.is_valid(request_id):
        lookups.append({"_id": ObjectId(request_id)})
    return {"$or": lookups}


# ---------------------------------------------------------------------------
# CRUD
# ---------------------------------------------------------------------------

def create_maintenance_request(request: dict) -> dict:
    data = dict(request)
    # Always generate ID server-side; ignore any client-supplied value
    data["request_id"] = generate_request_id()

    result = collection_maintenance.insert_one(data)
    return {
        "message": "Maintenance request created successfully",
        "id": str(result.inserted_id),
        "request_id": data["request_id"],
    }


def get_all_maintenance_requests() -> list:
    return [_normalize_request(r) for r in collection_maintenance.find()]


def get_maintenance_request(request_id: str) -> dict:
    request = collection_maintenance.find_one(_maintenance_lookup(request_id))
    if request:
        return _normalize_request(request)
    return {"message": "Maintenance request not found"}


def update_maintenance_request(request_id: str, updated_data: dict) -> dict:
    sanitized_data = dict(updated_data or {})
    sanitized_data.pop("_id", None)
    sanitized_data.pop("id", None)
    sanitized_data.pop("request_id", None)  # ID must never change after creation

    result = collection_maintenance.update_one(
        _maintenance_lookup(request_id),
        {"$set": sanitized_data},
    )

    if result.matched_count:
        return {"message": "Maintenance request updated successfully"}
    return {"message": "Maintenance request not found"}


def delete_maintenance_request(request_id: str) -> dict:
    result = collection_maintenance.delete_one(_maintenance_lookup(request_id))

    if result.deleted_count:
        # Reset counter if all requests are gone
        if collection_maintenance.count_documents({}) == 0:
            collection_counters.update_one(
                {"_id": "maintenance"},
                {"$set": {"sequence_value": 0}},
                upsert=True,
            )
        return {"message": "Maintenance request deleted successfully"}

    return {"message": "Maintenance request not found"}
