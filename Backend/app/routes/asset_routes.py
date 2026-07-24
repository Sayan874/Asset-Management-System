from fastapi import APIRouter
from app.controllers.asset_controller import (
    create_asset,
    get_all_assets,
    get_asset,
    update_asset,
    delete_asset,
    peek_next_asset_id,
)

router = APIRouter()


# NEXT ID (must be declared before /{asset_id} to avoid route conflict)
@router.get("/assets/next-id")
def next_id():
    return {"asset_id": peek_next_asset_id()}



# CREATE
@router.post("/assets")
def create(asset: dict):
    return create_asset(asset)


# READ ALL
@router.get("/assets")
def read_all():
    return get_all_assets()


# READ ONE
@router.get("/assets/{asset_id}")
def read(asset_id: str):
    return get_asset(asset_id)


# UPDATE
@router.put("/assets/{asset_id}")
def update(asset_id: str, asset: dict):
    return update_asset(asset_id, asset)


# DELETE
@router.delete("/assets/{asset_id}")
def delete(asset_id: str):
    return delete_asset(asset_id)