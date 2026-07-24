from fastapi import APIRouter

from app.controllers.employee_controller import (
    create_employee,
    get_all_employees,
    get_employee,
    update_employee,
    delete_employee
)

router = APIRouter()


# CREATE
@router.post("/employees")
def create(employee: dict):
    return create_employee(employee)


# READ ALL
@router.get("/employees")
def read_all():
    return get_all_employees()


# READ ONE
@router.get("/employees/{employee_id}")
def read(employee_id: str):
    return get_employee(employee_id)


# UPDATE
@router.put("/employees/{employee_id}")
def update(employee_id: str, employee: dict):
    return update_employee(employee_id, employee)


# DELETE
@router.delete("/employees/{employee_id}")
def delete(employee_id: str):
    return delete_employee(employee_id)


@router.post("/users")
def create_user(user: dict):
    return create_employee(user)


@router.get("/users")
def read_all_users():
    return get_all_employees()


@router.get("/users/{user_id}")
def read_user(user_id: str):
    return get_employee(user_id)


@router.put("/users/{user_id}")
def update_user(user_id: str, user: dict):
    return update_employee(user_id, user)


@router.delete("/users/{user_id}")
def delete_user(user_id: str):
    return delete_employee(user_id)
