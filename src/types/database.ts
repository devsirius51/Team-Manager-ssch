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
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      application_notes: {
        Row: {
          application_id: string
          author_id: string
          body: string
          created_at: string
          id: string
          updated_at: string
        }
        Insert: {
          application_id: string
          author_id: string
          body: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_notes_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      application_status_history: {
        Row: {
          application_id: string
          changed_by_id: string
          created_at: string
          from_status: Database["public"]["Enums"]["application_status"] | null
          id: string
          note: string | null
          to_status: Database["public"]["Enums"]["application_status"]
        }
        Insert: {
          application_id: string
          changed_by_id: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["application_status"] | null
          id?: string
          note?: string | null
          to_status: Database["public"]["Enums"]["application_status"]
        }
        Update: {
          application_id?: string
          changed_by_id?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["application_status"] | null
          id?: string
          note?: string | null
          to_status?: Database["public"]["Enums"]["application_status"]
        }
        Relationships: [
          {
            foreignKeyName: "application_status_history_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_status_history_changed_by_id_fkey"
            columns: ["changed_by_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          bidder_id: string
          candidate_profile_id: string
          created_at: string
          id: string
          job_id: string
          job_description_snapshot: string | null
          offered_at: string | null
          organization_id: string
          resume_file_name: string | null
          resume_label: string | null
          resume_storage_path: string | null
          status: Database["public"]["Enums"]["application_status"]
          submitted_at: string | null
          updated_at: string
        }
        Insert: {
          bidder_id: string
          candidate_profile_id: string
          created_at?: string
          id?: string
          job_id: string
          job_description_snapshot?: string | null
          offered_at?: string | null
          organization_id: string
          resume_file_name?: string | null
          resume_label?: string | null
          resume_storage_path?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          bidder_id?: string
          candidate_profile_id?: string
          created_at?: string
          id?: string
          job_id?: string
          job_description_snapshot?: string | null
          offered_at?: string | null
          organization_id?: string
          resume_file_name?: string | null
          resume_label?: string | null
          resume_storage_path?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_bidder_id_fkey"
            columns: ["bidder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_candidate_profile_id_fkey"
            columns: ["candidate_profile_id"]
            isOneToOne: false
            referencedRelation: "candidate_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      application_captures: {
        Row: {
          application_id: string | null
          bidder_id: string
          candidate_profile_id: string
          capture_type: string
          captured_at: string
          created_at: string
          file_name: string
          id: string
          job_id: string
          mime_type: string
          organization_id: string
          page_title: string | null
          page_url: string
          storage_path: string
        }
        Insert: {
          application_id?: string | null
          bidder_id: string
          candidate_profile_id: string
          capture_type?: string
          captured_at?: string
          created_at?: string
          file_name: string
          id?: string
          job_id: string
          mime_type?: string
          organization_id: string
          page_title?: string | null
          page_url: string
          storage_path: string
        }
        Update: {
          application_id?: string | null
          bidder_id?: string
          candidate_profile_id?: string
          capture_type?: string
          captured_at?: string
          created_at?: string
          file_name?: string
          id?: string
          job_id?: string
          mime_type?: string
          organization_id?: string
          page_title?: string | null
          page_url?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_captures_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_captures_bidder_id_fkey"
            columns: ["bidder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_captures_candidate_profile_id_fkey"
            columns: ["candidate_profile_id"]
            isOneToOne: false
            referencedRelation: "candidate_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_captures_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_captures_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      bidder_billable_events: {
        Row: {
          amount: number
          bidder_id: string
          candidate_profile_id: string
          created_at: string
          id: string
          job_id: string
          organization_id: string
          rate_per_bid: number
        }
        Insert: {
          amount: number
          bidder_id: string
          candidate_profile_id: string
          created_at?: string
          id?: string
          job_id: string
          organization_id: string
          rate_per_bid: number
        }
        Update: {
          amount?: number
          bidder_id?: string
          candidate_profile_id?: string
          created_at?: string
          id?: string
          job_id?: string
          organization_id?: string
          rate_per_bid?: number
        }
        Relationships: [
          {
            foreignKeyName: "bidder_billable_events_bidder_id_fkey"
            columns: ["bidder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bidder_billable_events_candidate_profile_id_fkey"
            columns: ["candidate_profile_id"]
            isOneToOne: false
            referencedRelation: "candidate_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bidder_billable_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bidder_billable_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          organization_id: string
          payload: Json
        }
        Insert: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          organization_id: string
          payload?: Json
        }
        Update: {
          action?: Database["public"]["Enums"]["audit_action"]
          actor_id?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          organization_id?: string
          payload?: Json
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      candidate_profile_projects: {
        Row: {
          candidate_profile_id: string
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          name: string
          sort_order: number
          start_date: string | null
          tech_stack: string[]
          updated_at: string
          url: string | null
        }
        Insert: {
          candidate_profile_id: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name: string
          sort_order?: number
          start_date?: string | null
          tech_stack?: string[]
          updated_at?: string
          url?: string | null
        }
        Update: {
          candidate_profile_id?: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          name?: string
          sort_order?: number
          start_date?: string | null
          tech_stack?: string[]
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "candidate_profile_projects_candidate_profile_id_fkey"
            columns: ["candidate_profile_id"]
            isOneToOne: false
            referencedRelation: "candidate_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      candidate_profiles: {
        Row: {
          city: string | null
          created_at: string
          display_name: string
          email: string | null
          id: string
          linkedin_url: string | null
          manager_notes: string | null
          organization_id: string
          phone: string | null
          portfolio_url: string | null
          provider_id: string
          resume_file_name: string | null
          resume_mime_type: string | null
          resume_size_bytes: number | null
          resume_source_text: string | null
          resume_storage_path: string | null
          skills: string[]
          state: string | null
          status: Database["public"]["Enums"]["candidate_profile_status"]
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name: string
          id?: string
          linkedin_url?: string | null
          organization_id: string
          portfolio_url?: string | null
          provider_id: string
          resume_file_name?: string | null
          resume_mime_type?: string | null
          resume_size_bytes?: number | null
          resume_storage_path?: string | null
          skills?: string[]
          status?: Database["public"]["Enums"]["candidate_profile_status"]
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          linkedin_url?: string | null
          organization_id?: string
          portfolio_url?: string | null
          provider_id?: string
          resume_file_name?: string | null
          resume_mime_type?: string | null
          resume_size_bytes?: number | null
          resume_storage_path?: string | null
          skills?: string[]
          status?: Database["public"]["Enums"]["candidate_profile_status"]
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "candidate_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "candidate_profiles_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      interviews: {
        Row: {
          application_id: string
          caller_id: string | null
          completed_at: string | null
          created_at: string
          duration_minutes: number | null
          id: string
          meeting_link: string | null
          organization_id: string
          outcome: Database["public"]["Enums"]["interview_outcome"]
          outcome_notes: string | null
          outcome_reason: string | null
          outcome_reason_note: string | null
          prep_notes: string | null
          recording_url: string | null
          recruiter_email: string | null
          recruiter_name: string | null
          scheduled_at: string
          status: Database["public"]["Enums"]["interview_status"]
          timezone: string
          updated_at: string
        }
        Insert: {
          application_id: string
          caller_id?: string | null
          completed_at?: string | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          meeting_link?: string | null
          organization_id: string
          outcome?: Database["public"]["Enums"]["interview_outcome"]
          outcome_notes?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          prep_notes?: string | null
          recording_url?: string | null
          recruiter_email?: string | null
          recruiter_name?: string | null
          scheduled_at: string
          status?: Database["public"]["Enums"]["interview_status"]
          timezone?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          caller_id?: string | null
          completed_at?: string | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          meeting_link?: string | null
          organization_id?: string
          outcome?: Database["public"]["Enums"]["interview_outcome"]
          outcome_notes?: string | null
          outcome_reason?: string | null
          outcome_reason_note?: string | null
          prep_notes?: string | null
          recording_url?: string | null
          recruiter_email?: string | null
          recruiter_name?: string | null
          scheduled_at?: string
          status?: Database["public"]["Enums"]["interview_status"]
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interviews_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interviews_caller_id_fkey"
            columns: ["caller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interviews_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      job_assignments: {
        Row: {
          assigned_at: string
          assigned_by_id: string
          bidder_id: string
          expires_at: string | null
          id: string
          job_id: string
          organization_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by_id: string
          bidder_id: string
          expires_at?: string | null
          id?: string
          job_id: string
          organization_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by_id?: string
          bidder_id?: string
          expires_at?: string | null
          id?: string
          job_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_assignments_assigned_by_id_fkey"
            columns: ["assigned_by_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_assignments_bidder_id_fkey"
            columns: ["bidder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_assignments_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_assignments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      job_profile_tags: {
        Row: {
          applied: boolean
          candidate_profile_id: string
          created_at: string
          id: string
          job_id: string
          skip_reason: string | null
          updated_at: string
        }
        Insert: {
          applied?: boolean
          candidate_profile_id: string
          created_at?: string
          id?: string
          job_id: string
          skip_reason?: string | null
          updated_at?: string
        }
        Update: {
          applied?: boolean
          candidate_profile_id?: string
          created_at?: string
          id?: string
          job_id?: string
          skip_reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_profile_tags_candidate_profile_id_fkey"
            columns: ["candidate_profile_id"]
            isOneToOne: false
            referencedRelation: "candidate_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_profile_tags_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      job_sources: {
        Row: {
          config: Json
          created_at: string
          enabled: boolean
          id: string
          last_run_at: string | null
          name: string
          organization_id: string
          scrape_interval_minutes: number
          type: Database["public"]["Enums"]["job_source_type"]
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name: string
          organization_id: string
          scrape_interval_minutes?: number
          type: Database["public"]["Enums"]["job_source_type"]
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name?: string
          organization_id?: string
          scrape_interval_minutes?: number
          type?: Database["public"]["Enums"]["job_source_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_sources_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          added_by_id: string | null
          apply_blocked_at: string | null
          apply_blocked_by_id: string | null
          apply_blocked_manual: boolean
          apply_blocked_reason: string | null
          assigned_to_id: string | null
          claimed_at: string | null
          claimed_by_id: string | null
          company: string
          created_at: string
          description: string | null
          employment_type: Database["public"]["Enums"]["employment_type"] | null
          experience_level: string | null
          expires_at: string | null
          external_id: string | null
          id: string
          location: string | null
          organization_id: string
          posted_at: string | null
          salary_range: string | null
          scrape_run_id: string | null
          scraped_at: string | null
          skip_reason: string | null
          source_id: string | null
          source_type: Database["public"]["Enums"]["job_source_type"]
          status: Database["public"]["Enums"]["job_status"]
          tags: string[]
          tech_stack: string[]
          title: string
          updated_at: string
          url: string
          url_hash: string
          work_mode: Database["public"]["Enums"]["work_mode"] | null
        }
        Insert: {
          added_by_id?: string | null
          apply_blocked_at?: string | null
          apply_blocked_by_id?: string | null
          apply_blocked_manual?: boolean
          apply_blocked_reason?: string | null
          assigned_to_id?: string | null
          claimed_at?: string | null
          claimed_by_id?: string | null
          company: string
          created_at?: string
          description?: string | null
          employment_type?:
            | Database["public"]["Enums"]["employment_type"]
            | null
          experience_level?: string | null
          expires_at?: string | null
          external_id?: string | null
          id?: string
          location?: string | null
          organization_id: string
          posted_at?: string | null
          salary_range?: string | null
          scrape_run_id?: string | null
          scraped_at?: string | null
          skip_reason?: string | null
          source_id?: string | null
          source_type?: Database["public"]["Enums"]["job_source_type"]
          status?: Database["public"]["Enums"]["job_status"]
          tags?: string[]
          tech_stack?: string[]
          title: string
          updated_at?: string
          url: string
          url_hash: string
          work_mode?: Database["public"]["Enums"]["work_mode"] | null
        }
        Update: {
          added_by_id?: string | null
          apply_blocked_at?: string | null
          apply_blocked_by_id?: string | null
          apply_blocked_manual?: boolean
          apply_blocked_reason?: string | null
          assigned_to_id?: string | null
          claimed_at?: string | null
          claimed_by_id?: string | null
          company?: string
          created_at?: string
          description?: string | null
          employment_type?:
            | Database["public"]["Enums"]["employment_type"]
            | null
          experience_level?: string | null
          expires_at?: string | null
          external_id?: string | null
          id?: string
          location?: string | null
          organization_id?: string
          posted_at?: string | null
          salary_range?: string | null
          scrape_run_id?: string | null
          scraped_at?: string | null
          skip_reason?: string | null
          source_id?: string | null
          source_type?: Database["public"]["Enums"]["job_source_type"]
          status?: Database["public"]["Enums"]["job_status"]
          tags?: string[]
          tech_stack?: string[]
          title?: string
          updated_at?: string
          url?: string
          url_hash?: string
          work_mode?: Database["public"]["Enums"]["work_mode"] | null
        }
        Relationships: [
          {
            foreignKeyName: "jobs_assigned_to_id_fkey"
            columns: ["assigned_to_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_claimed_by_id_fkey"
            columns: ["claimed_by_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_scrape_run_id_fkey"
            columns: ["scrape_run_id"]
            isOneToOne: false
            referencedRelation: "scrape_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "job_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          organization_id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          organization_id: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          organization_id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      profile_bidder_assignments: {
        Row: {
          assigned_at: string
          assigned_by_id: string
          bidder_id: string
          candidate_profile_id: string
          id: string
          organization_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by_id: string
          bidder_id: string
          candidate_profile_id: string
          id?: string
          organization_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by_id?: string
          bidder_id?: string
          candidate_profile_id?: string
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_bidder_assignments_assigned_by_id_fkey"
            columns: ["assigned_by_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_bidder_assignments_bidder_id_fkey"
            columns: ["bidder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_bidder_assignments_candidate_profile_id_fkey"
            columns: ["candidate_profile_id"]
            isOneToOne: false
            referencedRelation: "candidate_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_bidder_assignments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          bidder_type: Database["public"]["Enums"]["bidder_type"]
          country: string | null
          created_at: string
          email: string
          first_name: string
          id: string
          last_name: string
          linkedin_url: string | null
          main_skills: string[]
          manager_notes: string | null
          organization_id: string
          phone: string | null
          rate_per_bid: number | null
          role: Database["public"]["Enums"]["app_user_role"]
          status: Database["public"]["Enums"]["app_user_status"]
          team_id: string | null
          telegram_username: string | null
          timezone: string | null
          updated_at: string
          years_experience: number | null
        }
        Insert: {
          bidder_type?: Database["public"]["Enums"]["bidder_type"]
          country?: string | null
          created_at?: string
          email: string
          first_name: string
          id: string
          last_name: string
          linkedin_url?: string | null
          main_skills?: string[]
          manager_notes?: string | null
          organization_id: string
          phone?: string | null
          rate_per_bid?: number | null
          role: Database["public"]["Enums"]["app_user_role"]
          status?: Database["public"]["Enums"]["app_user_status"]
          team_id?: string | null
          telegram_username?: string | null
          timezone?: string | null
          updated_at?: string
          years_experience?: number | null
        }
        Update: {
          bidder_type?: Database["public"]["Enums"]["bidder_type"]
          country?: string | null
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          last_name?: string
          linkedin_url?: string | null
          main_skills?: string[]
          manager_notes?: string | null
          organization_id?: string
          phone?: string | null
          rate_per_bid?: number | null
          role?: Database["public"]["Enums"]["app_user_role"]
          status?: Database["public"]["Enums"]["app_user_status"]
          team_id?: string | null
          telegram_username?: string | null
          timezone?: string | null
          updated_at?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      scrape_runs: {
        Row: {
          created_at: string
          error_message: string | null
          finished_at: string | null
          id: string
          jobs_created: number
          jobs_duplicated: number
          jobs_found: number
          organization_id: string
          source_id: string
          started_at: string
          status: Database["public"]["Enums"]["scrape_run_status"]
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          jobs_created?: number
          jobs_duplicated?: number
          jobs_found?: number
          organization_id: string
          source_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["scrape_run_status"]
        }
        Update: {
          created_at?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          jobs_created?: number
          jobs_duplicated?: number
          jobs_found?: number
          organization_id?: string
          source_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["scrape_run_status"]
        }
        Relationships: [
          {
            foreignKeyName: "scrape_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scrape_runs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "job_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          id: string
          manager_id: string | null
          name: string
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          manager_id?: string | null
          name: string
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          manager_id?: string | null
          name?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_org_id: { Args: never; Returns: string }
      current_user_role: {
        Args: never
        Returns: Database["public"]["Enums"]["app_user_role"]
      }
      current_user_team_id: { Args: never; Returns: string }
      is_admin_or_above: { Args: never; Returns: boolean }
      is_manager_or_above: { Args: never; Returns: boolean }
      shares_team_with: { Args: { target_team_id: string }; Returns: boolean }
    }
    Enums: {
      app_user_role:
        | "super_admin"
        | "admin"
        | "manager"
        | "bidder"
        | "caller"
        | "profile_provider"
      app_user_status: "active" | "inactive" | "suspended"
      bidder_type: "internal" | "external"
      application_status:
        | "draft"
        | "submitted"
        | "recruiter_replied"
        | "interview_scheduled"
        | "interview_done"
        | "won"
        | "lost"
        | "withdrawn"
      audit_action:
        | "create"
        | "update"
        | "delete"
        | "status_change"
        | "assign"
        | "reassign"
      candidate_profile_status: "active" | "paused" | "archived"
      employment_type: "full_time" | "contract" | "part_time"
      interview_outcome:
        | "pending"
        | "passed"
        | "failed"
        | "next_round"
        | "withdrawn"
      interview_status: "scheduled" | "completed" | "cancelled" | "no_show"
      job_source_type: "linkedin" | "joblight" | "manual" | "other"
      job_status:
        | "new"
        | "available"
        | "claimed"
        | "applied"
        | "closed"
        | "expired"
      scrape_run_status: "running" | "success" | "failed"
      work_mode: "remote" | "onsite" | "hybrid"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_user_role: [
        "super_admin",
        "admin",
        "manager",
        "bidder",
        "caller",
        "profile_provider",
      ],
      app_user_status: ["active", "inactive", "suspended"],
      bidder_type: ["internal", "external"],
      application_status: [
        "draft",
        "submitted",
        "recruiter_replied",
        "interview_scheduled",
        "interview_done",
        "won",
        "lost",
        "withdrawn",
      ],
      audit_action: [
        "create",
        "update",
        "delete",
        "status_change",
        "assign",
        "reassign",
      ],
      candidate_profile_status: ["active", "paused", "archived"],
      employment_type: ["full_time", "contract", "part_time"],
      interview_outcome: [
        "pending",
        "passed",
        "failed",
        "next_round",
        "withdrawn",
      ],
      interview_status: ["scheduled", "completed", "cancelled", "no_show"],
      job_source_type: ["linkedin", "joblight", "manual", "other"],
      job_status: [
        "new",
        "available",
        "claimed",
        "applied",
        "closed",
        "expired",
      ],
      scrape_run_status: ["running", "success", "failed"],
      work_mode: ["remote", "onsite", "hybrid"],
    },
  },
} as const
