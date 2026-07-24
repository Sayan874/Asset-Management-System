from fastapi import APIRouter

from app.controllers.department_controller import (
    create_department,
    delete_department,
    get_all_departments,
    get_department,
    update_department,
    peek_next_department_id,
)

router = APIRouter()


# NEXT ID — declared before /{department_id} to avoid route conflicts
@router.get("/departments/next-id")
def next_id():
    return {"department_id": peek_next_department_id()}



@router.post("/departments")
def create(department: dict):
    return create_department(department)


@router.get("/departments")
def read_all():
    return get_all_departments()


@router.get("/departments/{department_id}")
def read(department_id: str):
    return get_department(department_id)


@router.put("/departments/{department_id}")
def update(department_id: str, department: dict):
    return update_department(department_id, department)


@router.delete("/departments/{department_id}")
def delete(department_id: str):
    return delete_department(department_id)
