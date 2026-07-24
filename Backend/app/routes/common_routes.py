from fastapi import APIRouter

from app.database import collection_departments, collection_employees, collection as collection_assets


router = APIRouter()


def _pick(doc, *keys):
    """Return the first non-empty value for the given keys."""
    for k in keys:
        v = doc.get(k)
        if v:
            return str(v)
    return ""


@router.get("/common/master-data")
def master_data():
    """
    Return lightweight dropdown payloads for departments, employees, and assets.
    Used by all front-end forms to build live relational dropdowns.
    """
    departments = [
        {
            "department_id": _pick(d, "department_id"),
            "department_name": _pick(d, "department_name"),
        }
        for d in collection_departments.find(
            {}, {"department_id": 1, "department_name": 1, "_id": 0}
        )
        if d.get("department_id")
    ]

    employees = [
        {
            "employee_id": _pick(e, "employee_id", "emp_id"),
            "name": _pick(e, "name", "employee_name", "full_name"),
        }
        for e in collection_employees.find(
            {}, {"employee_id": 1, "emp_id": 1, "name": 1, "employee_name": 1, "full_name": 1, "_id": 0}
        )
        if _pick(e, "employee_id", "emp_id")
    ]

    assets = [
        {
            "asset_id": _pick(a, "asset_id"),
            "asset_name": _pick(a, "asset_name", "name"),
        }
        for a in collection_assets.find(
            {}, {"asset_id": 1, "asset_name": 1, "name": 1, "_id": 0}
        )
        if a.get("asset_id")
    ]

    return {
        "departments": departments,
        "employees": employees,
        "assets": assets,
    }
