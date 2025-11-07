from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from sqlalchemy import create_engine, Column, Integer, String, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = FastAPI()

# Allow frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Use Neon PostgreSQL from environment variable
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError(" DATABASE_URL not found in .env file")

print(f" Connecting to Neon PostgreSQL...")

# Create engine for PostgreSQL
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Database model
class TransactionDB(Base):
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    description = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    type = Column(String, nullable=False)  # "income" or "expense"

# Create tables
try:
    Base.metadata.create_all(bind=engine)
    print(" Neon PostgreSQL database connected and tables created successfully!")
except Exception as e:
    print(f" Database connection error: {e}")

# Dependency to get database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Pydantic models
class Transaction(BaseModel):
    description: str
    amount: float
    type: str  # "income" or "expense"

class TransactionResponse(BaseModel):
    id: int
    description: str
    amount: float
    type: str
    
    class Config:
        from_attributes = True

@app.get("/")
def read_root():
    return {"message": "Budget Tracker API with Neon PostgreSQL is running"}

@app.get("/transactions", response_model=List[TransactionResponse])
def get_transactions(db: Session = Depends(get_db)):
    transactions = db.query(TransactionDB).order_by(TransactionDB.id.desc()).all()
    return transactions

@app.get("/balance")
def get_balance(db: Session = Depends(get_db)):
    transactions = db.query(TransactionDB).all()
    total_income = sum(t.amount for t in transactions if t.type == "income")
    total_expenses = sum(t.amount for t in transactions if t.type == "expense")
    balance = total_income - total_expenses
    
    return {
        "income": total_income,
        "expenses": total_expenses,
        "balance": balance,
        "transaction_count": len(transactions)
    }

@app.post("/transactions", response_model=TransactionResponse)
def add_transaction(transaction: Transaction, db: Session = Depends(get_db)):
    if transaction.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    
    if transaction.type not in ["income", "expense"]:
        raise HTTPException(status_code=400, detail="Type must be 'income' or 'expense'")
    
    db_transaction = TransactionDB(
        description=transaction.description,
        amount=transaction.amount,
        type=transaction.type
    )
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

@app.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: int, db: Session = Depends(get_db)):
    transaction = db.query(TransactionDB).filter(TransactionDB.id == transaction_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    db.delete(transaction)
    db.commit()
    return {"message": "Transaction deleted"}

# Optional: Clear all data (for testing)
@app.delete("/transactions")
def delete_all_transactions(db: Session = Depends(get_db)):
    try:
        db.query(TransactionDB).delete()
        db.commit()
        return {"message": "All transactions deleted"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))