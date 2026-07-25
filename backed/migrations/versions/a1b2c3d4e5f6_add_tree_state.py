"""add tree_state table for canonical aitree json

Revision ID: a1b2c3d4e5f6
Revises: e9b594a7d625
Create Date: 2026-07-25 12:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "a1b2c3d4e5f6"
down_revision: Union[str, None] = "e9b594a7d625"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tree_state",
        sa.Column("blob", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False, server_default="2"),
        sa.Column(
            "kind",
            sa.String(length=50),
            nullable=False,
            server_default="ai-evolution-tree",
        ),
        sa.Column("format", sa.String(length=20), nullable=True),
        sa.Column("generated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("exported_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("node_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("connection_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("trunk_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "source",
            sa.String(length=20),
            nullable=False,
            server_default="seed",
        ),
        sa.Column("crawl_log_id", sa.UUID(), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("source IN ('seed', 'weekly', 'manual')", name="ck_tree_state_source"),
        sa.ForeignKeyConstraint(["crawl_log_id"], ["crawl_logs.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_tree_state_created_at"),
        "tree_state",
        ["created_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_tree_state_source"),
        "tree_state",
        ["source"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_tree_state_source"), table_name="tree_state")
    op.drop_index(op.f("ix_tree_state_created_at"), table_name="tree_state")
    op.drop_table("tree_state")
