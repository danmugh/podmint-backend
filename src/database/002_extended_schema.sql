-- Update users table with usage tracking
ALTER TABLE users ADD COLUMN IF NOT EXISTS usage JSONB DEFAULT '{
  "current_month": {
    "podcasts_generated": 0,
    "characters_used": 0,
    "total_duration_seconds": 0
  },
  "limits": {
    "monthly_podcasts": 5,
    "max_characters_per_generation": 5000,
    "max_duration_per_podcast": 300
  }
}';

-- Update projects table with enhanced metadata
ALTER TABLE projects ADD COLUMN IF NOT EXISTS audio_metadata JSONB;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS description TEXT;

-- Add generation logs table for analytics
CREATE TABLE IF NOT EXISTS generation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('started', 'completed', 'failed')),
  characters_processed INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER,
  error_message TEXT,
  elevenlabs_request_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_generation_logs_user_id ON generation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_generation_logs_created_at ON generation_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_created_at ON projects(created_at);

-- Add updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
CREATE TRIGGER update_projects_updated_at 
    BEFORE UPDATE ON projects 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();