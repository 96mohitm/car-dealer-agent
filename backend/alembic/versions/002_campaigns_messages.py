"""Campaigns and messages

Revision ID: 002
Revises: 001
"""

from alembic import op

revision = "002"
down_revision = "001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        DO $$ BEGIN CREATE TYPE campaignchannel AS ENUM ('facebook_marketplace');
        EXCEPTION WHEN duplicate_object THEN null; END $$;
        DO $$ BEGIN CREATE TYPE campaignstatus AS ENUM ('draft', 'active', 'completed');
        EXCEPTION WHEN duplicate_object THEN null; END $$;
        DO $$ BEGIN CREATE TYPE callstatus AS ENUM ('idle', 'ringing', 'in_progress', 'completed');
        EXCEPTION WHEN duplicate_object THEN null; END $$;
        DO $$ BEGIN CREATE TYPE messagesender AS ENUM ('lead', 'agent');
        EXCEPTION WHEN duplicate_object THEN null; END $$;
        DO $$ BEGIN CREATE TYPE messagetype AS ENUM ('text', 'phone_reveal', 'call_transcript');
        EXCEPTION WHEN duplicate_object THEN null; END $$;

        CREATE TABLE IF NOT EXISTS campaigns (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(200) NOT NULL,
            vehicle_id VARCHAR(36) NOT NULL REFERENCES vehicles(id),
            channel campaignchannel NOT NULL DEFAULT 'facebook_marketplace',
            status campaignstatus NOT NULL DEFAULT 'draft',
            listing_id VARCHAR(100),
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        ALTER TABLE leads ALTER COLUMN phone DROP NOT NULL;
        ALTER TABLE leads ADD COLUMN IF NOT EXISTS campaign_id VARCHAR(36) REFERENCES campaigns(id);
        ALTER TABLE leads ADD COLUMN IF NOT EXISTS call_status callstatus NOT NULL DEFAULT 'idle';
        ALTER TABLE leads ADD COLUMN IF NOT EXISTS call_transcript TEXT;

        CREATE TABLE IF NOT EXISTS messages (
            id VARCHAR(36) PRIMARY KEY,
            lead_id VARCHAR(36) NOT NULL REFERENCES leads(id),
            sender messagesender NOT NULL,
            content TEXT NOT NULL,
            message_type messagetype NOT NULL DEFAULT 'text',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DROP TABLE IF EXISTS messages;
        ALTER TABLE leads DROP COLUMN IF EXISTS call_transcript;
        ALTER TABLE leads DROP COLUMN IF EXISTS call_status;
        ALTER TABLE leads DROP COLUMN IF EXISTS campaign_id;
        ALTER TABLE leads ALTER COLUMN phone SET NOT NULL;
        DROP TABLE IF EXISTS campaigns;
        DROP TYPE IF EXISTS messagetype;
        DROP TYPE IF EXISTS messagesender;
        DROP TYPE IF EXISTS callstatus;
        DROP TYPE IF EXISTS campaignstatus;
        DROP TYPE IF EXISTS campaignchannel;
        """
    )
