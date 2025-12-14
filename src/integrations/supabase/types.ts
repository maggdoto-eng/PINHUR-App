export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      assets: {
        Row: {
          asset_type: string | null
          created_at: string | null
          file_size: number | null
          folder: string | null
          id: string
          name: string
          program_id: string | null
          uploaded_by: string | null
          url: string
        }
        Insert: {
          asset_type?: string | null
          created_at?: string | null
          file_size?: number | null
          folder?: string | null
          id?: string
          name: string
          program_id?: string | null
          uploaded_by?: string | null
          url: string
        }
        Update: {
          asset_type?: string | null
          created_at?: string | null
          file_size?: number | null
          folder?: string | null
          id?: string
          name?: string
          program_id?: string | null
          uploaded_by?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          id: string
          target_id: string | null
          target_type: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      badges: {
        Row: {
          challenge_id: string | null
          color: string | null
          created_at: string | null
          criteria: string | null
          description: string | null
          icon: string | null
          id: string
          name: string
          points_required: number | null
        }
        Insert: {
          challenge_id?: string | null
          color?: string | null
          created_at?: string | null
          criteria?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          points_required?: number | null
        }
        Update: {
          challenge_id?: string | null
          color?: string | null
          created_at?: string | null
          criteria?: string | null
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          points_required?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "badges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_submissions: {
        Row: {
          challenge_id: string
          id: string
          points_awarded: number | null
          proof_media_url: string | null
          proof_text: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          submitted_at: string | null
          user_id: string
        }
        Insert: {
          challenge_id: string
          id?: string
          points_awarded?: number | null
          proof_media_url?: string | null
          proof_text?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          challenge_id?: string
          id?: string
          points_awarded?: number | null
          proof_media_url?: string | null
          proof_text?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_submissions_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      challenges: {
        Row: {
          auto_approve: boolean | null
          category: Database["public"]["Enums"]["challenge_category"]
          created_at: string | null
          created_by: string | null
          deadline: string | null
          description: string | null
          id: string
          instructions: string | null
          is_active: boolean | null
          points: number | null
          program_id: string | null
          proof_required: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          auto_approve?: boolean | null
          category: Database["public"]["Enums"]["challenge_category"]
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          points?: number | null
          program_id?: string | null
          proof_required?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          auto_approve?: boolean | null
          category?: Database["public"]["Enums"]["challenge_category"]
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          points?: number | null
          program_id?: string | null
          proof_required?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "challenges_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      community_guidelines: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          is_active: boolean | null
          version: number | null
        }
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          version?: number | null
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_active?: boolean | null
          version?: number | null
        }
        Relationships: []
      }
      event_rsvps: {
        Row: {
          attended: boolean | null
          created_at: string | null
          event_id: string
          id: string
          status: string | null
          user_id: string
        }
        Insert: {
          attended?: boolean | null
          created_at?: string | null
          event_id: string
          id?: string
          status?: string | null
          user_id: string
        }
        Update: {
          attended?: boolean | null
          created_at?: string | null
          event_id?: string
          id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          end_time: string | null
          event_date: string
          id: string
          location: string | null
          max_volunteers: number | null
          program_id: string | null
          project_id: string | null
          start_time: string | null
          status: Database["public"]["Enums"]["event_status"] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_time?: string | null
          event_date: string
          id?: string
          location?: string | null
          max_volunteers?: number | null
          program_id?: string | null
          project_id?: string | null
          start_time?: string | null
          status?: Database["public"]["Enums"]["event_status"] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_time?: string | null
          event_date?: string
          id?: string
          location?: string | null
          max_volunteers?: number | null
          program_id?: string | null
          project_id?: string | null
          start_time?: string | null
          status?: Database["public"]["Enums"]["event_status"] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      leaderboard_settings: {
        Row: {
          created_at: string | null
          id: string
          is_enabled: boolean | null
          program_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_enabled?: boolean | null
          program_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_enabled?: boolean | null
          program_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leaderboard_settings_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: true
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_campaigns: {
        Row: {
          body: string
          created_at: string | null
          created_by: string | null
          id: string
          notification_type: Database["public"]["Enums"]["notification_type"]
          scheduled_at: string | null
          sent_at: string | null
          status: string | null
          target_districts: string[] | null
          target_programs: string[] | null
          title: string
        }
        Insert: {
          body: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          notification_type: Database["public"]["Enums"]["notification_type"]
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          target_districts?: string[] | null
          target_programs?: string[] | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          notification_type?: Database["public"]["Enums"]["notification_type"]
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          target_districts?: string[] | null
          target_programs?: string[] | null
          title?: string
        }
        Relationships: []
      }
      notification_logs: {
        Row: {
          body: string | null
          campaign_id: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          opened_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          campaign_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          opened_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          campaign_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          opened_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "notification_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          apply_link: string | null
          category: Database["public"]["Enums"]["opportunity_category"]
          created_at: string | null
          created_by: string | null
          deadline: string | null
          description: string | null
          eligibility: string | null
          id: string
          is_featured: boolean | null
          is_online: boolean | null
          location: string | null
          organization: string | null
          program_id: string | null
          source_tag: string | null
          status: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          apply_link?: string | null
          category: Database["public"]["Enums"]["opportunity_category"]
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          eligibility?: string | null
          id?: string
          is_featured?: boolean | null
          is_online?: boolean | null
          location?: string | null
          organization?: string | null
          program_id?: string | null
          source_tag?: string | null
          status?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          apply_link?: string | null
          category?: Database["public"]["Enums"]["opportunity_category"]
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          eligibility?: string | null
          id?: string
          is_featured?: boolean | null
          is_online?: boolean | null
          location?: string | null
          organization?: string | null
          program_id?: string | null
          source_tag?: string | null
          status?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunity_saves: {
        Row: {
          created_at: string | null
          id: string
          opportunity_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          opportunity_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          opportunity_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opportunity_saves_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_permissions: {
        Row: {
          created_at: string | null
          id: string
          module: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          module: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          module?: string
          user_id?: string
        }
        Relationships: []
      }
      poll_votes: {
        Row: {
          created_at: string | null
          id: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "polls"
            referencedColumns: ["id"]
          },
        ]
      }
      polls: {
        Row: {
          created_at: string | null
          created_by: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          options: Json
          program_id: string | null
          question: string
          start_date: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          options: Json
          program_id?: string | null
          question: string
          start_date?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          options?: Json
          program_id?: string | null
          question?: string
          start_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "polls_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      post_bookmarks: {
        Row: {
          created_at: string | null
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_bookmarks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string | null
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string | null
          comments_count: number | null
          content: string | null
          created_at: string | null
          district_tags: string[] | null
          id: string
          is_featured: boolean | null
          is_pinned: boolean | null
          is_published: boolean | null
          likes_count: number | null
          media_type: string | null
          media_url: string | null
          post_type: Database["public"]["Enums"]["post_type"]
          program_id: string | null
          scheduled_at: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          author_id?: string | null
          comments_count?: number | null
          content?: string | null
          created_at?: string | null
          district_tags?: string[] | null
          id?: string
          is_featured?: boolean | null
          is_pinned?: boolean | null
          is_published?: boolean | null
          likes_count?: number | null
          media_type?: string | null
          media_url?: string | null
          post_type: Database["public"]["Enums"]["post_type"]
          program_id?: string | null
          scheduled_at?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          author_id?: string | null
          comments_count?: number | null
          content?: string | null
          created_at?: string | null
          district_tags?: string[] | null
          id?: string
          is_featured?: boolean | null
          is_pinned?: boolean | null
          is_published?: boolean | null
          likes_count?: number | null
          media_type?: string | null
          media_url?: string | null
          post_type?: Database["public"]["Enums"]["post_type"]
          program_id?: string | null
          scheduled_at?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          created_at: string | null
          date_of_birth: string | null
          designation: string | null
          email: string
          first_name: string
          gender: Database["public"]["Enums"]["gender_type"] | null
          id: string
          interests: Database["public"]["Enums"]["interest_type"][] | null
          last_name: string
          organization: string | null
          phone_number: string | null
          points: number | null
          university_college: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          designation?: string | null
          email: string
          first_name: string
          gender?: Database["public"]["Enums"]["gender_type"] | null
          id: string
          interests?: Database["public"]["Enums"]["interest_type"][] | null
          last_name: string
          organization?: string | null
          phone_number?: string | null
          points?: number | null
          university_college?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          designation?: string | null
          email?: string
          first_name?: string
          gender?: Database["public"]["Enums"]["gender_type"] | null
          id?: string
          interests?: Database["public"]["Enums"]["interest_type"][] | null
          last_name?: string
          organization?: string | null
          phone_number?: string | null
          points?: number | null
          university_college?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      program_cohorts: {
        Row: {
          id: string
          joined_at: string | null
          program_id: string
          status: string | null
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string | null
          program_id: string
          status?: string | null
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string | null
          program_id?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_cohorts_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_days: {
        Row: {
          created_at: string | null
          date: string | null
          day_number: number
          description: string | null
          id: string
          program_id: string
          title: string
        }
        Insert: {
          created_at?: string | null
          date?: string | null
          day_number: number
          description?: string | null
          id?: string
          program_id: string
          title: string
        }
        Update: {
          created_at?: string | null
          date?: string | null
          day_number?: number
          description?: string | null
          id?: string
          program_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_days_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_organizers: {
        Row: {
          created_at: string | null
          id: string
          program_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          program_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          program_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_organizers_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_partners: {
        Row: {
          created_at: string | null
          custom_relation: string | null
          id: string
          logo_url: string | null
          name: string
          program_id: string
          relation_type: string
        }
        Insert: {
          created_at?: string | null
          custom_relation?: string | null
          id?: string
          logo_url?: string | null
          name: string
          program_id: string
          relation_type?: string
        }
        Update: {
          created_at?: string | null
          custom_relation?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          program_id?: string
          relation_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_partners_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_reports: {
        Row: {
          challenges_completed: boolean | null
          created_at: string | null
          id: string
          organizer_id: string
          proceedings_completed: boolean | null
          program_id: string
          recommendations_completed: boolean | null
          status: string
          updated_at: string | null
        }
        Insert: {
          challenges_completed?: boolean | null
          created_at?: string | null
          id?: string
          organizer_id: string
          proceedings_completed?: boolean | null
          program_id: string
          recommendations_completed?: boolean | null
          status?: string
          updated_at?: string | null
        }
        Update: {
          challenges_completed?: boolean | null
          created_at?: string | null
          id?: string
          organizer_id?: string
          proceedings_completed?: boolean | null
          program_id?: string
          recommendations_completed?: boolean | null
          status?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_reports_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      program_speakers: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          id: string
          name: string
          organization: string | null
          program_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          id?: string
          name: string
          organization?: string | null
          program_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          id?: string
          name?: string
          organization?: string | null
          program_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_speakers_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          categories_enabled: string[] | null
          created_at: string | null
          created_by: string | null
          description: string | null
          display_title: string | null
          districts: string[] | null
          end_date: string | null
          id: string
          is_active: boolean | null
          join_code: string | null
          location: string | null
          logo_url: string | null
          name: string
          number_of_days: number | null
          partners: string[] | null
          primary_color: string | null
          qr_code_url: string | null
          secondary_color: string | null
          start_date: string | null
          status: string | null
          target_participants: number | null
          theme_text: string | null
          updated_at: string | null
          visibility: string | null
        }
        Insert: {
          categories_enabled?: string[] | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_title?: string | null
          districts?: string[] | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          join_code?: string | null
          location?: string | null
          logo_url?: string | null
          name: string
          number_of_days?: number | null
          partners?: string[] | null
          primary_color?: string | null
          qr_code_url?: string | null
          secondary_color?: string | null
          start_date?: string | null
          status?: string | null
          target_participants?: number | null
          theme_text?: string | null
          updated_at?: string | null
          visibility?: string | null
        }
        Update: {
          categories_enabled?: string[] | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          display_title?: string | null
          districts?: string[] | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          join_code?: string | null
          location?: string | null
          logo_url?: string | null
          name?: string
          number_of_days?: number | null
          partners?: string[] | null
          primary_color?: string | null
          qr_code_url?: string | null
          secondary_color?: string | null
          start_date?: string | null
          status?: string | null
          target_participants?: number | null
          theme_text?: string | null
          updated_at?: string | null
          visibility?: string | null
        }
        Relationships: []
      }
      project_members: {
        Row: {
          id: string
          joined_at: string | null
          project_id: string
          role: string | null
          user_id: string
        }
        Insert: {
          id?: string
          joined_at?: string | null
          project_id: string
          role?: string | null
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string | null
          project_id?: string
          role?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_updates: {
        Row: {
          content: string
          created_at: string | null
          created_by: string | null
          id: string
          media_url: string | null
          project_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          media_url?: string | null
          project_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          media_url?: string | null
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_updates_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          category: Database["public"]["Enums"]["project_category"]
          created_at: string | null
          creator_id: string | null
          description: string | null
          district: string | null
          id: string
          is_approved: boolean | null
          problem: string | null
          program_id: string | null
          solution: string | null
          status: Database["public"]["Enums"]["project_status"] | null
          title: string
          updated_at: string | null
          volunteer_open: boolean | null
        }
        Insert: {
          category: Database["public"]["Enums"]["project_category"]
          created_at?: string | null
          creator_id?: string | null
          description?: string | null
          district?: string | null
          id?: string
          is_approved?: boolean | null
          problem?: string | null
          program_id?: string | null
          solution?: string | null
          status?: Database["public"]["Enums"]["project_status"] | null
          title: string
          updated_at?: string | null
          volunteer_open?: boolean | null
        }
        Update: {
          category?: Database["public"]["Enums"]["project_category"]
          created_at?: string | null
          creator_id?: string | null
          description?: string | null
          district?: string | null
          id?: string
          is_approved?: boolean | null
          problem?: string | null
          program_id?: string | null
          solution?: string | null
          status?: Database["public"]["Enums"]["project_status"] | null
          title?: string
          updated_at?: string | null
          volunteer_open?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      report_challenges_lessons: {
        Row: {
          additional_notes: string | null
          challenges_faced: string | null
          created_at: string | null
          id: string
          lessons_learned: string | null
          program_report_id: string
          updated_at: string | null
        }
        Insert: {
          additional_notes?: string | null
          challenges_faced?: string | null
          created_at?: string | null
          id?: string
          lessons_learned?: string | null
          program_report_id: string
          updated_at?: string | null
        }
        Update: {
          additional_notes?: string | null
          challenges_faced?: string | null
          created_at?: string | null
          id?: string
          lessons_learned?: string | null
          program_report_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_challenges_lessons_program_report_id_fkey"
            columns: ["program_report_id"]
            isOneToOne: true
            referencedRelation: "program_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_recommendations: {
        Row: {
          continuity_plan: string | null
          created_at: string | null
          follow_up_actions: Json | null
          id: string
          program_report_id: string
          recommendations_participants: string | null
          recommendations_unodc: string | null
          updated_at: string | null
          workshop_improvements: string | null
        }
        Insert: {
          continuity_plan?: string | null
          created_at?: string | null
          follow_up_actions?: Json | null
          id?: string
          program_report_id: string
          recommendations_participants?: string | null
          recommendations_unodc?: string | null
          updated_at?: string | null
          workshop_improvements?: string | null
        }
        Update: {
          continuity_plan?: string | null
          created_at?: string | null
          follow_up_actions?: Json | null
          id?: string
          program_report_id?: string
          recommendations_participants?: string | null
          recommendations_unodc?: string | null
          updated_at?: string | null
          workshop_improvements?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_recommendations_program_report_id_fkey"
            columns: ["program_report_id"]
            isOneToOne: true
            referencedRelation: "program_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          action_taken: string | null
          created_at: string | null
          id: string
          reason: string | null
          report_type: Database["public"]["Enums"]["report_type"]
          reporter_id: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["report_status"] | null
          target_id: string
        }
        Insert: {
          action_taken?: string | null
          created_at?: string | null
          id?: string
          reason?: string | null
          report_type: Database["public"]["Enums"]["report_type"]
          reporter_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"] | null
          target_id: string
        }
        Update: {
          action_taken?: string | null
          created_at?: string | null
          id?: string
          reason?: string | null
          report_type?: Database["public"]["Enums"]["report_type"]
          reporter_id?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["report_status"] | null
          target_id?: string
        }
        Relationships: []
      }
      session_attendance: {
        Row: {
          id: string
          marked_at: string | null
          marked_by: string | null
          session_id: string
          user_id: string
        }
        Insert: {
          id?: string
          marked_at?: string | null
          marked_by?: string | null
          session_id: string
          user_id: string
        }
        Update: {
          id?: string
          marked_at?: string | null
          marked_by?: string | null
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_proceedings: {
        Row: {
          activities: Json | null
          created_at: string | null
          id: string
          key_points: Json | null
          program_report_id: string
          session_id: string
          summary: string | null
          tools_frameworks: Json | null
          updated_at: string | null
        }
        Insert: {
          activities?: Json | null
          created_at?: string | null
          id?: string
          key_points?: Json | null
          program_report_id: string
          session_id: string
          summary?: string | null
          tools_frameworks?: Json | null
          updated_at?: string | null
        }
        Update: {
          activities?: Json | null
          created_at?: string | null
          id?: string
          key_points?: Json | null
          program_report_id?: string
          session_id?: string
          summary?: string | null
          tools_frameworks?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "session_proceedings_program_report_id_fkey"
            columns: ["program_report_id"]
            isOneToOne: false
            referencedRelation: "program_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_proceedings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_reflections: {
        Row: {
          created_at: string | null
          id: string
          reflection_text: string
          session_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          reflection_text: string
          session_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          reflection_text?: string
          session_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_reflections_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_resources: {
        Row: {
          created_at: string | null
          id: string
          resource_type: string | null
          session_id: string
          title: string
          url: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          resource_type?: string | null
          session_id: string
          title: string
          url: string
        }
        Update: {
          created_at?: string | null
          id?: string
          resource_type?: string | null
          session_id?: string
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_resources_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      session_speakers: {
        Row: {
          created_at: string | null
          id: string
          session_id: string
          speaker_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          session_id: string
          speaker_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          session_id?: string
          speaker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_speakers_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_speakers_speaker_id_fkey"
            columns: ["speaker_id"]
            isOneToOne: false
            referencedRelation: "program_speakers"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          allow_self_attendance: boolean | null
          created_at: string | null
          created_by: string | null
          day_id: string | null
          description: string | null
          duration_minutes: number | null
          end_time: string | null
          facilitator_avatar: string | null
          facilitator_bio: string | null
          facilitator_name: string | null
          facilitator_organization: string | null
          id: string
          is_published: boolean | null
          join_link: string | null
          learning_outcomes: Json | null
          location: string | null
          program_id: string | null
          recording_url: string | null
          reflection_prompt: string | null
          session_date: string
          start_time: string
          status: string | null
          tags: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          allow_self_attendance?: boolean | null
          created_at?: string | null
          created_by?: string | null
          day_id?: string | null
          description?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          facilitator_avatar?: string | null
          facilitator_bio?: string | null
          facilitator_name?: string | null
          facilitator_organization?: string | null
          id?: string
          is_published?: boolean | null
          join_link?: string | null
          learning_outcomes?: Json | null
          location?: string | null
          program_id?: string | null
          recording_url?: string | null
          reflection_prompt?: string | null
          session_date: string
          start_time: string
          status?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          allow_self_attendance?: boolean | null
          created_at?: string | null
          created_by?: string | null
          day_id?: string | null
          description?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          facilitator_avatar?: string | null
          facilitator_bio?: string | null
          facilitator_name?: string | null
          facilitator_organization?: string | null
          id?: string
          is_published?: boolean | null
          join_link?: string | null
          learning_outcomes?: Json | null
          location?: string | null
          program_id?: string | null
          recording_url?: string | null
          reflection_prompt?: string | null
          session_date?: string
          start_time?: string
          status?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_day_id_fkey"
            columns: ["day_id"]
            isOneToOne: false
            referencedRelation: "program_days"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_questions: {
        Row: {
          created_at: string | null
          id: string
          is_required: boolean | null
          options: Json | null
          order_index: number | null
          question_text: string
          question_type: Database["public"]["Enums"]["question_type"]
          survey_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_required?: boolean | null
          options?: Json | null
          order_index?: number | null
          question_text: string
          question_type: Database["public"]["Enums"]["question_type"]
          survey_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_required?: boolean | null
          options?: Json | null
          order_index?: number | null
          question_text?: string
          question_type?: Database["public"]["Enums"]["question_type"]
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          completed_at: string | null
          id: string
          responses: Json
          survey_id: string
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          id?: string
          responses: Json
          survey_id: string
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          id?: string
          responses?: Json
          survey_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          is_push_enabled: boolean | null
          program_id: string | null
          pushed_at: string | null
          session_id: string | null
          start_date: string | null
          survey_type: string | null
          target_age_max: number | null
          target_age_min: number | null
          target_districts: string[] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          is_push_enabled?: boolean | null
          program_id?: string | null
          pushed_at?: string | null
          session_id?: string | null
          start_date?: string | null
          survey_type?: string | null
          target_age_max?: number | null
          target_age_min?: number | null
          target_districts?: string[] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          is_push_enabled?: boolean | null
          program_id?: string | null
          pushed_at?: string | null
          session_id?: string | null
          start_date?: string | null
          survey_type?: string | null
          target_age_max?: number | null
          target_age_min?: number | null
          target_districts?: string[] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "surveys_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surveys_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          badge_id: string
          earned_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_program_organizer: {
        Args: { _program_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "organizer" | "participant"
      challenge_category:
        | "kindness"
        | "leadership"
        | "community"
        | "culture"
        | "environment"
      event_status: "upcoming" | "ongoing" | "completed" | "cancelled"
      gender_type: "male" | "female" | "other" | "prefer_not_to_say"
      interest_type:
        | "leadership"
        | "skills_jobs"
        | "community_service"
        | "climate"
        | "entrepreneurship"
        | "arts_culture"
        | "human_rights"
        | "sports"
        | "health"
        | "technology"
      notification_type:
        | "announcement"
        | "session_reminder"
        | "survey_reminder"
        | "challenge_reminder"
        | "opportunity_deadline"
        | "general"
      opportunity_category:
        | "course"
        | "scholarship"
        | "job"
        | "volunteer"
        | "grant"
      post_type:
        | "announcement"
        | "highlight"
        | "story"
        | "challenge"
        | "resource"
        | "video"
      project_category:
        | "education"
        | "health"
        | "environment"
        | "culture"
        | "technology"
      project_status: "idea" | "in_progress" | "completed" | "rejected"
      question_type:
        | "multiple_choice"
        | "scale"
        | "short_answer"
        | "long_answer"
      report_status: "pending" | "reviewed" | "resolved" | "dismissed"
      report_type: "post" | "project" | "comment" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "organizer", "participant"],
      challenge_category: [
        "kindness",
        "leadership",
        "community",
        "culture",
        "environment",
      ],
      event_status: ["upcoming", "ongoing", "completed", "cancelled"],
      gender_type: ["male", "female", "other", "prefer_not_to_say"],
      interest_type: [
        "leadership",
        "skills_jobs",
        "community_service",
        "climate",
        "entrepreneurship",
        "arts_culture",
        "human_rights",
        "sports",
        "health",
        "technology",
      ],
      notification_type: [
        "announcement",
        "session_reminder",
        "survey_reminder",
        "challenge_reminder",
        "opportunity_deadline",
        "general",
      ],
      opportunity_category: [
        "course",
        "scholarship",
        "job",
        "volunteer",
        "grant",
      ],
      post_type: [
        "announcement",
        "highlight",
        "story",
        "challenge",
        "resource",
        "video",
      ],
      project_category: [
        "education",
        "health",
        "environment",
        "culture",
        "technology",
      ],
      project_status: ["idea", "in_progress", "completed", "rejected"],
      question_type: [
        "multiple_choice",
        "scale",
        "short_answer",
        "long_answer",
      ],
      report_status: ["pending", "reviewed", "resolved", "dismissed"],
      report_type: ["post", "project", "comment", "user"],
    },
  },
} as const
