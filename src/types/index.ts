export interface User {
    id: string;
    email: string;
    name: string;
    password_hash: string;
    plan: 'free' | 'pro' | 'enterprise';
    usage: {
      current_month: {
        podcasts_generated: number;
        characters_used: number;
        total_duration_seconds: number;
      };
      limits: {
        monthly_podcasts: number | null;
        max_characters_per_generation: number;
        max_duration_per_podcast: number;
      };
    };
    created_at: Date;
    updated_at: Date;
  }
  
  export interface Project {
    id: string;
    user_id: string;
    name: string;
    description?: string;
    script_content: string;
    voice_settings: {
      voice_id: string;
      stability: number;
      similarity_boost: number;
      style: number;
      use_speaker_boost: boolean;
    };
    status: 'draft' | 'generating' | 'completed' | 'failed';
    audio_url?: string;
    audio_metadata?: {
      duration_seconds: number;
      file_size_bytes: number;
      format: string;
    };
    created_at: Date;
    updated_at: Date;
  }
  
  export interface Voice {
    id: string;
    name: string;
    gender: 'Male' | 'Female';
    accent: string;
    description: string;
    category: 'Generated' | 'Cloned' | 'Professional';
    preview_url?: string;
    elevenlabs_voice_id: string;
    is_active: boolean;
    fine_tuning_available: boolean;
  }