import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

# Defaults to a local SQLite file inside the backend folder, so the API runs
# without any configuration. Override with DATABASE_URL in backend/.env.
BACKEND_DIR = Path(__file__).resolve().parent.parent
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{BACKEND_DIR / 'eco_conscious.db'}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def test_database_connection():
    try:
        with engine.connect():
            print("✅ Database connected successfully!")
            return True
    except Exception as e:
        print("❌ Database connection failed!")
        print(e)
        return False