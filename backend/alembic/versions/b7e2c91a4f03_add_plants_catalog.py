"""Add expandable bilingual plants catalog.

Revision ID: b7e2c91a4f03
Revises: 982a86e6577d
Create Date: 2026-12-31

Additive migration only: creates a new `plants` table and idempotently seeds
documented agronomic ranges. No existing user, land or assessment records are
modified or deleted.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

from app.services.plant_catalog import seed_plants

revision: str = "b7e2c91a4f03"
down_revision: Union[str, None] = "982a86e6577d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "plants",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("plant_key", sa.String(length=100), nullable=False),
        sa.Column("name_en", sa.String(length=150), nullable=False),
        sa.Column("name_ta", sa.String(length=200), nullable=False),
        sa.Column("scientific_name", sa.String(length=150), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("description_en", sa.Text(), nullable=False),
        sa.Column("description_ta", sa.Text(), nullable=False),
        sa.Column("soil_en", sa.Text(), nullable=False),
        sa.Column("soil_ta", sa.Text(), nullable=False),
        sa.Column("soil_types", sa.JSON(), nullable=False),
        sa.Column("ph", sa.JSON(), nullable=False),
        sa.Column("temp_c", sa.JSON(), nullable=False),
        sa.Column("humidity_pct", sa.JSON(), nullable=False),
        sa.Column("rainfall_mm", sa.JSON(), nullable=False),
        sa.Column("nutrients", sa.JSON(), nullable=False),
        sa.Column("water_need", sa.String(length=30), nullable=False),
        sa.Column("water_mm", sa.Integer(), nullable=False),
        sa.Column("water_en", sa.Text(), nullable=False),
        sa.Column("water_ta", sa.Text(), nullable=False),
        sa.Column("season_en", sa.Text(), nullable=False),
        sa.Column("season_ta", sa.Text(), nullable=False),
        sa.Column("season_codes", sa.JSON(), nullable=False),
        sa.Column("elevation_m", sa.JSON(), nullable=False),
        sa.Column("slope_max_deg", sa.Float(), nullable=False),
        sa.Column("guidance_en", sa.Text(), nullable=False),
        sa.Column("guidance_ta", sa.Text(), nullable=False),
        sa.Column("data_source_en", sa.Text(), nullable=False),
        sa.Column("data_source_ta", sa.Text(), nullable=False),
        sa.Column("ml_supported", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_plants_id", "plants", ["id"], unique=False)
    op.create_index("ix_plants_plant_key", "plants", ["plant_key"], unique=True)
    op.create_index("ix_plants_category", "plants", ["category"], unique=False)

    seed_plants(op.get_bind())


def downgrade() -> None:
    op.drop_index("ix_plants_category", table_name="plants")
    op.drop_index("ix_plants_plant_key", table_name="plants")
    op.drop_index("ix_plants_id", table_name="plants")
    op.drop_table("plants")
