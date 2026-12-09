from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession

# Synchronous engine for migrations and sync operations
engine = create_engine(
    "postgresql+asyncpg://postgres:postgres@localhost:5432/veylquanta",
    echo=False,
)

# Asynchronous engine for FastAPI
async_engine = create_async_engine(
    "postgresql+asyncpg://postgres:postgres@localhost:5432/veylquanta",
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
AsyncSessionLocal = sessionmaker(
    async_engine, class_=AsyncSession, autocommit=False, autoflush=False
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

async def get_async_db():
    async with AsyncSessionLocal() as session:
        yield session
