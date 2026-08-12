"""Add hod and program fields (SQLite batch mode)"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'c5c674f1dc46'
down_revision: Union[str, None] = '821d829f5554'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Use batch mode for SQLite to safely add columns and foreign key
    with op.batch_alter_table('departments') as batch_op:
        batch_op.add_column(sa.Column('hod', sa.String(length=255), nullable=True))

    with op.batch_alter_table('programs') as batch_op:
        batch_op.add_column(sa.Column('code', sa.String(length=50), nullable=True))
        batch_op.add_column(sa.Column('department_id', sa.Uuid(), nullable=True))
        batch_op.add_column(sa.Column('total_semesters', sa.Integer(), nullable=True))
        batch_op.create_foreign_key('fk_programs_departments', 'departments', ['department_id'], ['id'])


def downgrade() -> None:
    with op.batch_alter_table('programs') as batch_op:
        batch_op.drop_constraint('fk_programs_departments', type_='foreignkey')
        batch_op.drop_column('total_semesters')
        batch_op.drop_column('department_id')
        batch_op.drop_column('code')

    with op.batch_alter_table('departments') as batch_op:
        batch_op.drop_column('hod')
