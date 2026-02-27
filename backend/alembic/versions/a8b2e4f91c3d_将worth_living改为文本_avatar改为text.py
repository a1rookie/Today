"""将daily_records.worth_living改为Text类型，users.avatar改为Text类型

Revision ID: a8b2e4f91c3d
Revises: 14f3c9c1681c
Create Date: 2026-02-25 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a8b2e4f91c3d'
down_revision: Union[str, None] = '14f3c9c1681c'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 将 daily_records.worth_living 从 Boolean 改为 Text（存储"今天哪件事没白活"的文本内容）
    op.alter_column(
        'daily_records',
        'worth_living',
        existing_type=sa.Boolean(),
        type_=sa.Text(),
        existing_nullable=True,
        nullable=True,
        comment='今天哪件事没白活（文本内容）',
        postgresql_using='worth_living::text',
    )
    # 将 users.avatar 从 String(500) 改为 Text（支持 base64 图片或长URL）
    op.alter_column(
        'users',
        'avatar',
        existing_type=sa.String(500),
        type_=sa.Text(),
        existing_nullable=True,
        nullable=True,
        comment='头像URL或base64',
    )


def downgrade() -> None:
    op.alter_column(
        'users',
        'avatar',
        existing_type=sa.Text(),
        type_=sa.String(500),
        existing_nullable=True,
        nullable=True,
        comment='头像URL',
    )
    op.alter_column(
        'daily_records',
        'worth_living',
        existing_type=sa.Text(),
        type_=sa.Boolean(),
        existing_nullable=True,
        nullable=True,
        comment='今天值得活吗',
        postgresql_using='worth_living::boolean',
    )
