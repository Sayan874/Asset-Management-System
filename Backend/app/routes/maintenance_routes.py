from fastapi import APIRouter

from app.controllers.maintenance_controller import (
    create_maintenance_request,
    delete_maintenance_request,
    get_all_maintenance_requests,
    get_maintenance_request,
    update_maintenance_request,
    peek_next_request_id,
)

router = APIRouter()


# NEXT ID — declared before /{request_id} to avoid route conflicts
@router.get("/maintenance/next-id")
def next_id():
    return {"request_id": peek_next_request_id()}



@router.post("/maintenance")
def create(request: dict):
    return create_maintenance_request(request)


@router.get("/maintenance")
def read_all():
    return get_all_maintenance_requests()


@router.get("/maintenance/{request_id}")
def read(request_id: str):
    return get_maintenance_request(request_id)


@router.put("/maintenance/{request_id}")
def update(request_id: str, request: dict):
    return update_maintenance_request(request_id, request)


@router.delete("/maintenance/{request_id}")
def delete(request_id: str):
    return delete_maintenance_request(request_id)
