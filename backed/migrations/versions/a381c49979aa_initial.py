"""initial

Revision ID: a381c49979aa
Revises: 
Create Date: 2026-07-23 19:03:58.742126
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = 'a381c49979aa'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('events', sa.Column('open_source', sa.String(length=10), nullable=True))
    op.add_column('events', sa.Column('country', sa.String(length=20), nullable=True))
    op.add_column('events', sa.Column('architecture', sa.String(length=50), nullable=True))
    op.add_column('events', sa.Column('core_techs', postgresql.ARRAY(sa.Text()), nullable=False, server_default='{}'))
    op.alter_column('events', 'category',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(length=100),
               existing_nullable=True)
    op.alter_column('events', 'subcategory',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(length=100),
               existing_nullable=True)
    op.alter_column('events', 'importance',
               existing_type=sa.NUMERIC(precision=3, scale=2),
               type_=sa.Numeric(precision=4, scale=2),
               existing_nullable=True)
    op.create_index('idx_events_architecture', 'events', ['architecture'], unique=False)
    op.create_index('idx_events_country', 'events', ['country'], unique=False)
    op.create_index('idx_events_open_source', 'events', ['open_source'], unique=False)
    op.drop_column('events', 'sentiment')
    op.drop_constraint('ck_events_trunk', 'events', type_='check')
    op.create_check_constraint(
        'ck_events_trunk',
        'events',
        "trunk IN ('text', 'image', 'video', 'other')",
    )
    # ### end Alembic commands ###


def downgrade() -> None:
    op.drop_constraint('ck_events_trunk', 'events', type_='check')
    op.create_check_constraint(
        'ck_events_trunk',
        'events',
        "trunk IN ('llm', 'agent', 'hardware', 'product')",
    )
    op.add_column('events', sa.Column('sentiment', sa.NUMERIC(precision=3, scale=2), autoincrement=False, nullable=True))
    op.drop_index('idx_events_open_source', table_name='events')
    op.drop_index('idx_events_country', table_name='events')
    op.drop_index('idx_events_architecture', table_name='events')
    op.alter_column('events', 'importance',
               existing_type=sa.Numeric(precision=4, scale=2),
               type_=sa.NUMERIC(precision=3, scale=2),
               existing_nullable=True)
    op.alter_column('events', 'subcategory',
               existing_type=sa.String(length=100),
               type_=sa.VARCHAR(length=50),
               existing_nullable=True)
    op.alter_column('events', 'category',
               existing_type=sa.String(length=100),
               type_=sa.VARCHAR(length=50),
               existing_nullable=True)
    op.drop_column('events', 'core_techs')
    op.drop_column('events', 'architecture')
    op.drop_column('events', 'country')
    op.drop_column('events', 'open_source')
    # ### end Alembic commands ###