from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.asset_routes import router as asset_router
from app.routes.Employees_routes import router as employee_router
from app.routes.maintenance_routes import router as maintenance_router
from app.routes.department_routes import router as department_router
from app.routes.settings_routes import router as settings_router
from app.routes.common_routes import router as common_router



app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://10.195.182.194:3000",
    ],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|10\.195\.182\.194)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(asset_router)
app.include_router(employee_router)
app.include_router(maintenance_router)
app.include_router(department_router)
app.include_router(settings_router)
app.include_router(common_router)



@app.get("/")
def home():
    return {"message": "Asset Management API Running"}
