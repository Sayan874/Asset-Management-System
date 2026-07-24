## THIS FILE IS RESPONSIBLE FOR HANDLING THE LOGIC OF THE ASSET MANAGEMENT MODULE.
from datetime import datetime

from pymongo import ReturnDocument
from bson import ObjectId

from app.database import collection, collection_counters

FALLBACK_ASSETS = []



def get_next_sequence(name: str) -> int:
    """Atomically increment and return the next sequence value for `name`."""
    result = collection_counters.find_one_and_update(
        {"_id": name},
        {"$inc": {"sequence_value": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return result["sequence_value"]


def generate_asset_id() -> str:
    """Return a unique Asset ID in the format AST-YYYY-NNNN."""
    year = datetime.now().year
    seq = get_next_sequence("asset")
    return f"AST-{year}-{seq:04d}"


def peek_next_asset_id() -> str:
    """
    Return what the NEXT asset ID will look like, without consuming the sequence.
    Used by the frontend to display the upcoming ID in the Add Asset form.
    """
    year = datetime.now().year
    doc = collection_counters.find_one({"_id": "asset"})
    next_seq = (doc["sequence_value"] if doc else 0) + 1
    return f"AST-{year}-{next_seq:04d}"


# ---------------------------------------------------------------------------
# Lookup helper
# ---------------------------------------------------------------------------

def _normalize_asset(asset):
    if not asset:
        return None
    normalized = dict(asset)
    normalized["_id"] = str(normalized.get("_id") or normalized.get("asset_id") or "")
    return normalized


def _asset_lookup(asset_id: str) -> dict:
    lookups = [{"asset_id": asset_id}]
    if ObjectId.is_valid(asset_id):
        lookups.append({"_id": ObjectId(asset_id)})
    return {"$or": lookups}


# ---------------------------------------------------------------------------
# CRUD
# ---------------------------------------------------------------------------

# CREATE
def create_asset(asset: dict) -> dict:
    """Insert a new asset, auto-generating the asset_id server-side."""
    data = dict(asset)

    # Always generate ID server-side; ignore any client-supplied value
    data["asset_id"] = generate_asset_id()

    try:
        result = collection.insert_one(data)
        return {
            "message": "Asset created successfully",
            "id": str(result.inserted_id),
            "asset_id": data["asset_id"],
        }
    except Exception:
        fallback_asset = dict(data)
        fallback_asset["_id"] = str(len(FALLBACK_ASSETS) + 1)
        FALLBACK_ASSETS.append(fallback_asset)
        return {
            "message": "Asset created successfully",
            "id": fallback_asset["_id"],
            "asset_id": data["asset_id"],
        }


# READ ALL
def get_all_assets() -> list:
    try:
        return [_normalize_asset(asset) for asset in collection.find()]
    except Exception:
        return [_normalize_asset(asset) for asset in FALLBACK_ASSETS]


# READ ONE
def get_asset(asset_id: str) -> dict:
    try:
        asset = collection.find_one(_asset_lookup(asset_id))
        if asset:
            return _normalize_asset(asset)
    except Exception:
        for asset in FALLBACK_ASSETS:
            if asset.get("asset_id") == asset_id:
                return _normalize_asset(asset)
    return {"message": "Asset not found"}


# UPDATE
def update_asset(asset_id: str, updated_data: dict) -> dict:
    sanitized_data = dict(updated_data or {})
    sanitized_data.pop("_id", None)
    sanitized_data.pop("id", None)
    sanitized_data.pop("asset_id", None)   # ID must never change after creation

    try:
        result = collection.update_one(
            _asset_lookup(asset_id),
            {"$set": sanitized_data},
        )
        if result.matched_count:
            return {"message": "Asset updated successfully"}
        return {"message": "Asset not found"}
    except Exception:
        for index, asset in enumerate(FALLBACK_ASSETS):
            if asset.get("asset_id") == asset_id:
                updated_asset = dict(asset)
                updated_asset.update(sanitized_data)
                FALLBACK_ASSETS[index] = updated_asset
                return {"message": "Asset updated successfully"}
        return {"message": "Asset not found"}


# DELETE
def delete_asset(asset_id: str) -> dict:
    try:
        result = collection.delete_one(_asset_lookup(asset_id))
        if result.deleted_count:
            # If no assets remain, reset the counter so the next one starts at 0001
            if collection.count_documents({}) == 0:
                collection_counters.update_one(
                    {"_id": "asset"},
                    {"$set": {"sequence_value": 0}},
                    upsert=True,
                )
            return {"message": "Asset deleted successfully"}
        return {"message": "Asset not found"}
    except Exception:
        filtered = [a for a in FALLBACK_ASSETS if a.get("asset_id") != asset_id]
        if len(filtered) != len(FALLBACK_ASSETS):
            FALLBACK_ASSETS[:] = filtered
            if not FALLBACK_ASSETS:
                collection_counters.update_one(
                    {"_id": "asset"},
                    {"$set": {"sequence_value": 0}},
                    upsert=True,
                )
            return {"message": "Asset deleted successfully"}
        return {"message": "Asset not found"}
