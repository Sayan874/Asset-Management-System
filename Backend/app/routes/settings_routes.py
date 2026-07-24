from fastapi import APIRouter

from app.controllers.settings_controller import get_settings, update_settings

router = APIRouter()


@router.get("/settings")
def read_settings():
    return get_settings()


@router.put("/settings")
def save_settings(settings: dict):
    return update_settings(settings)
