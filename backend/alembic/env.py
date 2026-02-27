"""
Alembic Environment
数据库迁移环境配置
"""

import asyncio
from logging.config import fileConfig
from sqlalchemy import pool
from sqlalchemy.ext.asyncio import async_engine_from_config
from alembic import context
from app.core.config import settings
from app.core.database import Base
from app.models import User, SmsLog, DailyRecord

# Alembic Config object
config = context.config

# 设置数据库 URL（使用 raw 模式避免 % 字符解析问题）
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# 直接在这里设置 URL，避免 ConfigParser 的插值问题
database_url = settings.DATABASE_URL
if database_url:
    # 替换 Alembic 配置的 URL
    config.set_main_option("sqlalchemy.url", database_url.replace('%', '%%'))

# 添加模型的 MetaData
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection):
    context.configure(connection=connection, target_metadata=target_metadata)

    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    connectable = async_engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
