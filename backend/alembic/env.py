import os
from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

from app.database import DATABASE_URL, build_engine_kwargs, normalize_database_url
from app import models  # noqa: F401 - ensure all models are registered on Base.metadata

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = models.Base.metadata


def get_url() -> str:
    return normalize_database_url(os.getenv("DATABASE_URL", DATABASE_URL))


def run_migrations_offline() -> None:
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    url = get_url()
    engine_kwargs = build_engine_kwargs(url)
    # Build engine directly (avoids configparser '%' interpolation issues on URL-encoded passwords)
    connectable = create_engine(
        url,
        poolclass=pool.NullPool,
        connect_args=engine_kwargs.get("connect_args", {}),
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
