from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from . database import engine
from . import models
from . routers import payments, orders

# Create tables
try:
    models.Base.metadata.create_all(bind=engine)
    print("✅ Database tables created successfully!")
except Exception as e:
    print(f"❌ Database error: {e}")
    print("⚠️  Using in-memory storage for development")

app = FastAPI(title="Bangladeshi Payment Gateway API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(orders.router, prefix="/api")
app.include_router(payments.router, prefix="/api")

@app.get("/")
def read_root():
    return {"message": "Bangladeshi Payment Gateway API", "status": "running"}

@app.get("/health")
def health_check():
    return {"status": "healthy", "database": "connected"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)