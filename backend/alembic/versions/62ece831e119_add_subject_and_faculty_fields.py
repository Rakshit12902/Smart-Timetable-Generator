"""Add subject and faculty fields

Revision ID: 62ece831e119
Revises: c5c674f1dc46
Create Date: 2026-08-06 20:00:27.966711

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '62ece831e119'
down_revision: Union[str, None] = 'c5c674f1dc46'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Use batch mode for SQLite
    with op.batch_alter_table('faculty') as batch_op:
        batch_op.add_column(sa.Column('specialization', sa.String(length=255), nullable=True))

    with op.batch_alter_table('subjects') as batch_op:
        batch_op.add_column(sa.Column('semester', sa.Integer(), nullable=False, server_default='1'))
        batch_op.add_column(sa.Column('type', sa.String(length=50), nullable=False, server_default='Theory'))


def downgrade() -> None:
    with op.batch_alter_table('subjects') as batch_op:
        batch_op.drop_column('type')
        batch_op.drop_column('semester')

    with op.batch_alter_table('faculty') as batch_op:
        batch_op.drop_column('specialization')
