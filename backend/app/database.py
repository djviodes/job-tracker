import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# In docker-compose this gets overridden to point at the postgres service.
# Defaulting to a local Postgres connection string for clarity.
DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql://tracker:tracker@localhost:5432/job_tracker"
)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
