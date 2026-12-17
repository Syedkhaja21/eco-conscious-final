import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

# Defaults to a local SQLite file inside the backend folder, so the API runs
# without any configuration. Override with DATABASE_URL in backend/.env.
BACKEND_DIR = Path(__file__).resolve().parent.parent
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{BACKEND_DIR / 'eco_conscious.db'}"

if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgresql://",
        "postgresql+psycopg://",
        1
    )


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


def ensure_schema():
    """
    Add columns introduced after the first release to an existing database
    (create_all() only creates missing tables, it never alters old ones).
    """
    upgrades = {
        "community_actions": {"delete_token": "VARCHAR(64)"},
        "users": {
            "password_hash": "VARCHAR(255)",
            "home_query": "VARCHAR(120)",
            "home_label": "VARCHAR(200)",
            "home_lat": "FLOAT",
            "home_lon": "FLOAT",
            "aqi_threshold": "INTEGER DEFAULT 201",
            "heat_alerts": "BOOLEAN DEFAULT TRUE",
            "email_alerts": "BOOLEAN DEFAULT FALSE",
        },
    }
    inspector = inspect(engine)
    with engine.begin() as connection:
        for table, columns in upgrades.items():
            if table not in inspector.get_table_names():
                continue
            existing = {c["name"] for c in inspector.get_columns(table)}
            for column, ddl in columns.items():
                if column not in existing:
                    connection.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}"))
