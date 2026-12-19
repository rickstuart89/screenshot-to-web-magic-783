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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_entries: {
        Row: {
          action: string
          after_data: Json | null
          before_data: Json | null
          created_at: string
          id: string
          record_id: string
          record_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          record_id: string
          record_type: string
          user_id: string
        }
        Update: {
          action?: string
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          record_id?: string
          record_type?: string
          user_id?: string
        }
        Relationships: []
      }
      devices: {
        Row: {
          approved_by: string | null
          created_at: string
          credential_hash: string
          credential_prefix: string
          id: string
          install_id: string
          last_seen_at: string | null
          name: string
          platform: string
          revoked_at: string | null
          revoked_by: string | null
          rotated_at: string | null
          status: string
          tenant_id: string
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          created_at?: string
          credential_hash: string
          credential_prefix: string
          id?: string
          install_id: string
          last_seen_at?: string | null
          name: string
          platform?: string
          revoked_at?: string | null
          revoked_by?: string | null
          rotated_at?: string | null
          status?: string
          tenant_id: string
          vehicle_id?: string | null
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          credential_hash?: string
          credential_prefix?: string
          id?: string
          install_id?: string
          last_seen_at?: string | null
          name?: string
          platform?: string
          revoked_at?: string | null
          revoked_by?: string | null
          rotated_at?: string | null
          status?: string
          tenant_id?: string
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devices_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      export_jobs: {
        Row: {
          completed_at: string | null
          created_at: string
          email_status: string
          error: string | null
          file_path: string | null
          format: string
          id: string
          period_from: string
          period_to: string
          recipient_email: string
          requested_by: string | null
          requested_by_device: string | null
          status: string
          summary: Json | null
          tenant_id: string
          vehicle_ids: string[]
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          email_status?: string
          error?: string | null
          file_path?: string | null
          format: string
          id?: string
          period_from: string
          period_to: string
          recipient_email: string
          requested_by?: string | null
          requested_by_device?: string | null
          status?: string
          summary?: Json | null
          tenant_id: string
          vehicle_ids: string[]
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          email_status?: string
          error?: string | null
          file_path?: string | null
          format?: string
          id?: string
          period_from?: string
          period_to?: string
          recipient_email?: string
          requested_by?: string | null
          requested_by_device?: string | null
          status?: string
          summary?: Json | null
          tenant_id?: string
          vehicle_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "export_jobs_requested_by_device_fkey"
            columns: ["requested_by_device"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_jobs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pairing_challenges: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          challenge_hash: string
          confirmed_at: string | null
          created_at: string
          device_id: string | null
          device_name: string
          expires_at: string
          failed_attempts: number
          id: string
          install_id: string
          manual_code_hash: string
          platform: string
          poll_secret_hash: string
          status: string
          tenant_id: string | null
          vehicle_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          challenge_hash: string
          confirmed_at?: string | null
          created_at?: string
          device_id?: string | null
          device_name: string
          expires_at: string
          failed_attempts?: number
          id?: string
          install_id: string
          manual_code_hash: string
          platform: string
          poll_secret_hash: string
          status?: string
          tenant_id?: string | null
          vehicle_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          challenge_hash?: string
          confirmed_at?: string | null
          created_at?: string
          device_id?: string | null
          device_name?: string
          expires_at?: string
          failed_attempts?: number
          id?: string
          install_id?: string
          manual_code_hash?: string
          platform?: string
          poll_secret_hash?: string
          status?: string
          tenant_id?: string | null
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pairing_challenges_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pairing_challenges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pairing_challenges_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          created_at: string
          customer: string
          end_date: string | null
          id: string
          location: string
          name: string
          notes: string
          number: string
          start_date: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer?: string
          end_date?: string | null
          id?: string
          location?: string
          name: string
          notes?: string
          number?: string
          start_date?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          customer?: string
          end_date?: string | null
          id?: string
          location?: string
          name?: string
          notes?: string
          number?: string
          start_date?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ritora_account_trials: {
        Row: {
          created_at: string
          trial_ends_at: string
          trial_started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          trial_ends_at: string
          trial_started_at: string
          user_id: string
        }
        Update: {
          created_at?: string
          trial_ends_at?: string
          trial_started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ritora_app_store_subscriptions: {
        Row: {
          created_at: string
          environment: string
          expires_at: string
          grace_expires_at: string | null
          is_upgraded: boolean
          last_notification: string | null
          original_transaction_id: string
          period: string
          plan: string
          product_id: string
          purchased_at: string
          renewal_signed_at: string | null
          revoked_at: string | null
          signed_at: string
          transaction_id: string
          updated_at: string
          user_id: string | null
          will_renew: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment: string
          expires_at: string
          grace_expires_at?: string | null
          is_upgraded?: boolean
          last_notification?: string | null
          original_transaction_id: string
          period: string
          plan: string
          product_id: string
          purchased_at: string
          renewal_signed_at?: string | null
          revoked_at?: string | null
          signed_at: string
          transaction_id: string
          updated_at?: string
          user_id?: string | null
          will_renew?: boolean | null
        }
        Update: {
          created_at?: string
          environment?: string
          expires_at?: string
          grace_expires_at?: string | null
          is_upgraded?: boolean
          last_notification?: string | null
          original_transaction_id?: string
          period?: string
          plan?: string
          product_id?: string
          purchased_at?: string
          renewal_signed_at?: string | null
          revoked_at?: string | null
          signed_at?: string
          transaction_id?: string
          updated_at?: string
          user_id?: string | null
          will_renew?: boolean | null
        }
        Relationships: []
      }
      ritora_customers: {
        Row: {
          address: string
          company_name: string
          contact_information: string
          created_at: string
          id: string
          name: string
          notes: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          company_name?: string
          contact_information?: string
          created_at?: string
          id: string
          name: string
          notes?: string
          user_id: string
        }
        Update: {
          address?: string
          company_name?: string
          contact_information?: string
          created_at?: string
          id?: string
          name?: string
          notes?: string
          user_id?: string
        }
        Relationships: []
      }
      ritora_deleted_accounts: {
        Row: {
          deleted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          user_id: string
        }
        Update: {
          deleted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ritora_integration_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ritora_iphone_links: {
        Row: {
          code_expires_at: string | null
          code_hash: string | null
          device_id: string | null
          device_name: string | null
          paired_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_expires_at?: string | null
          code_hash?: string | null
          device_id?: string | null
          device_name?: string | null
          paired_at?: string | null
          user_id: string
        }
        Update: {
          code_expires_at?: string | null
          code_hash?: string | null
          device_id?: string | null
          device_name?: string | null
          paired_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ritora_location_stay_deletions: {
        Row: {
          deleted_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          id: string
          user_id: string
        }
        Update: {
          deleted_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      ritora_location_stays: {
        Row: {
          address: string | null
          arrived_at: string
          client_updated_at: string
          created_at: string
          departed_at: string | null
          detection_method: string | null
          id: string
          latitude: number
          longitude: number
          trip_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          arrived_at: string
          client_updated_at: string
          created_at?: string
          departed_at?: string | null
          detection_method?: string | null
          id: string
          latitude: number
          longitude: number
          trip_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          arrived_at?: string
          client_updated_at?: string
          created_at?: string
          departed_at?: string | null
          detection_method?: string | null
          id?: string
          latitude?: number
          longitude?: number
          trip_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ritora_location_stays_trip_fk"
            columns: ["user_id", "trip_id"]
            isOneToOne: false
            referencedRelation: "ritora_trips"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      ritora_odometer_correction_deletions: {
        Row: {
          deleted_at: string
          id: string
          user_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          id: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          deleted_at?: string
          id?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: []
      }
      ritora_odometer_corrections: {
        Row: {
          client_updated_at: string
          created_at: string
          id: string
          note: string
          previous_reading_kilometers: number | null
          reading_kilometers: number
          recorded_at: string
          source: string
          updated_at: string
          user_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          client_updated_at: string
          created_at?: string
          id: string
          note?: string
          previous_reading_kilometers?: number | null
          reading_kilometers: number
          recorded_at: string
          source?: string
          updated_at?: string
          user_id: string
          vehicle_id: string
        }
        Update: {
          client_updated_at?: string
          created_at?: string
          id?: string
          note?: string
          previous_reading_kilometers?: number | null
          reading_kilometers?: number
          recorded_at?: string
          source?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ritora_odometer_corrections_vehicle_fk"
            columns: ["user_id", "vehicle_id"]
            isOneToOne: false
            referencedRelation: "ritora_vehicles"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      ritora_projects: {
        Row: {
          address: string
          created_at: string
          customer_id: string | null
          id: string
          name: string
          project_number: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          created_at?: string
          customer_id?: string | null
          id: string
          name: string
          project_number?: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          customer_id?: string | null
          id?: string
          name?: string
          project_number?: string
          user_id?: string
        }
        Relationships: []
      }
      ritora_trip_deletions: {
        Row: {
          deleted_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          deleted_at?: string
          id: string
          user_id: string
        }
        Update: {
          deleted_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      ritora_trips: {
        Row: {
          audit_entries: NonNullable<Json>
          business_distance_kilometers: number | null
          business_purpose: string | null
          classification: string
          client_updated_at: string | null
          corrected_distance_kilometers: number | null
          created_at: string
          customer_id: string | null
          destination_address: string
          detection_method: string
          detour_reason: string | null
          end_accuracy_meters: number | null
          end_latitude: number | null
          end_longitude: number | null
          ended_at: string | null
          gps_distance_kilometers: number | null
          id: string
          odometer_end: number | null
          odometer_start: number | null
          origin_address: string
          private_distance_kilometers: number | null
          project_id: string | null
          route_points: NonNullable<Json>
          start_accuracy_meters: number | null
          start_latitude: number | null
          start_longitude: number | null
          started_at: string
          updated_at: string
          user_id: string
          vehicle_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          audit_entries?: NonNullable<Json>
          business_distance_kilometers?: number | null
          business_purpose?: string | null
          classification?: string
          client_updated_at?: string | null
          corrected_distance_kilometers?: number | null
          created_at?: string
          customer_id?: string | null
          destination_address?: string
          detection_method?: string
          detour_reason?: string | null
          end_accuracy_meters?: number | null
          end_latitude?: number | null
          end_longitude?: number | null
          ended_at?: string | null
          gps_distance_kilometers?: number | null
          id: string
          odometer_end?: number | null
          odometer_start?: number | null
          origin_address?: string
          private_distance_kilometers?: number | null
          project_id?: string | null
          route_points?: NonNullable<Json>
          start_accuracy_meters?: number | null
          start_latitude?: number | null
          start_longitude?: number | null
          started_at: string
          updated_at?: string
          user_id: string
          vehicle_id: string
          version?: number
        }
        Update: {
          audit_entries?: NonNullable<Json>
          business_distance_kilometers?: number | null
          business_purpose?: string | null
          classification?: string
          client_updated_at?: string | null
          corrected_distance_kilometers?: number | null
          created_at?: string
          customer_id?: string | null
          destination_address?: string
          detection_method?: string
          detour_reason?: string | null
          end_accuracy_meters?: number | null
          end_latitude?: number | null
          end_longitude?: number | null
          ended_at?: string | null
          gps_distance_kilometers?: number | null
          id?: string
          odometer_end?: number | null
          odometer_start?: number | null
          origin_address?: string
          private_distance_kilometers?: number | null
          project_id?: string | null
          route_points?: NonNullable<Json>
          start_accuracy_meters?: number | null
          start_latitude?: number | null
          start_longitude?: number | null
          started_at?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string
          version?: number
        }
        Relationships: []
      }
      ritora_user_preferences: {
        Row: {
          created_at: string
          distance_unit: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distance_unit?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          distance_unit?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ritora_vehicles: {
        Row: {
          bluetooth_identifier: string | null
          created_at: string
          current_odometer: number | null
          fuel_type: string
          id: string
          initial_odometer: number | null
          is_default: boolean
          manufacturer: string
          model_name: string
          registration_number: string
          user_id: string
          vehicle_type: string
        }
        ComputedFields: never
        Insert: {
          bluetooth_identifier?: string | null
          created_at?: string
          current_odometer?: number | null
          fuel_type?: string
          id: string
          initial_odometer?: number | null
          is_default?: boolean
          manufacturer?: string
          model_name?: string
          registration_number?: string
          user_id: string
          vehicle_type?: string
        }
        Update: {
          bluetooth_identifier?: string | null
          created_at?: string
          current_odometer?: number | null
          fuel_type?: string
          id?: string
          initial_odometer?: number | null
          is_default?: boolean
          manufacturer?: string
          model_name?: string
          registration_number?: string
          user_id?: string
          vehicle_type?: string
        }
        Relationships: []
      }
      sync_mutations: {
        Row: {
          actor_user_id: string | null
          base_revision: number | null
          created_at: string
          device_id: string | null
          entity: string
          entity_id: string | null
          id: string
          idempotency_key: string
          op: string
          outcome: string
          result: NonNullable<Json>
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          base_revision?: number | null
          created_at?: string
          device_id?: string | null
          entity: string
          entity_id?: string | null
          id: string
          idempotency_key: string
          op: string
          outcome: string
          result: NonNullable<Json>
          tenant_id: string
        }
        Update: {
          actor_user_id?: string | null
          base_revision?: number | null
          created_at?: string
          device_id?: string | null
          entity?: string
          entity_id?: string | null
          id?: string
          idempotency_key?: string
          op?: string
          outcome?: string
          result?: NonNullable<Json>
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_mutations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_members: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["tenant_role"]
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["tenant_role"]
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["tenant_role"]
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      trip_audit_events: {
        Row: {
          action: string
          actor_device_id: string | null
          actor_user_id: string | null
          after_data: Json | null
          before_data: Json | null
          created_at: string
          id: string
          mutation_id: string | null
          reason: string | null
          tenant_id: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_device_id?: string | null
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          mutation_id?: string | null
          reason?: string | null
          tenant_id: string
          trip_id: string
        }
        Update: {
          action?: string
          actor_device_id?: string | null
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          id?: string
          mutation_id?: string | null
          reason?: string | null
          tenant_id?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_audit_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          business_purpose: string
          category: string
          change_seq: number
          classification: string
          created_at: string
          deleted_at: string | null
          device_id: string | null
          distance: number
          distance_source: string
          duration_seconds: number
          end_at: string | null
          end_lat: number | null
          end_lng: number | null
          end_location: string
          end_odometer: number | null
          id: string
          notes: string
          paused_at: string | null
          paused_seconds: number
          private_detour_km: number
          project_id: string | null
          revision: number
          source: string
          start_at: string
          start_lat: number | null
          start_lng: number | null
          start_location: string
          start_odometer: number | null
          status: string
          tenant_id: string
          updated_at: string
          user_id: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          business_purpose?: string
          category?: string
          change_seq?: number
          classification?: string
          created_at?: string
          deleted_at?: string | null
          device_id?: string | null
          distance?: number
          distance_source?: string
          duration_seconds?: number
          end_at?: string | null
          end_lat?: number | null
          end_lng?: number | null
          end_location?: string
          end_odometer?: number | null
          id?: string
          notes?: string
          paused_at?: string | null
          paused_seconds?: number
          private_detour_km?: number
          project_id?: string | null
          revision?: number
          source?: string
          start_at: string
          start_lat?: number | null
          start_lng?: number | null
          start_location?: string
          start_odometer?: number | null
          status?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
          vehicle_id: string
        }
        Update: {
          business_purpose?: string
          category?: string
          change_seq?: number
          classification?: string
          created_at?: string
          deleted_at?: string | null
          device_id?: string | null
          distance?: number
          distance_source?: string
          duration_seconds?: number
          end_at?: string | null
          end_lat?: number | null
          end_lng?: number | null
          end_location?: string
          end_odometer?: number | null
          id?: string
          notes?: string
          paused_at?: string | null
          paused_seconds?: number
          private_detour_km?: number
          project_id?: string | null
          revision?: number
          source?: string
          start_at?: string
          start_lat?: number | null
          start_lng?: number | null
          start_location?: string
          start_odometer?: number | null
          status?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trips_project_id_user_id_fkey"
            columns: ["project_id", "user_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "trips_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_vehicle_fk"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          archived_at: string | null
          brand: string
          change_seq: number
          created_at: string
          fuel: string
          id: string
          model: string
          name: string
          odometer: number
          registration: string
          revision: number
          start_odometer: number
          tenant_id: string
          updated_at: string
          usage_end: string | null
          usage_start: string | null
          user_id: string
          vin: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          brand?: string
          change_seq?: number
          created_at?: string
          fuel?: string
          id?: string
          model?: string
          name: string
          odometer?: number
          registration?: string
          revision?: number
          start_odometer?: number
          tenant_id?: string
          updated_at?: string
          usage_end?: string | null
          usage_start?: string | null
          user_id?: string
          vin?: string
        }
        Update: {
          archived_at?: string | null
          brand?: string
          change_seq?: number
          created_at?: string
          fuel?: string
          id?: string
          model?: string
          name?: string
          odometer?: number
          registration?: string
          revision?: number
          start_odometer?: number
          tenant_id?: string
          updated_at?: string
          usage_end?: string | null
          usage_start?: string | null
          user_id?: string
          vin?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      work_entries: {
        Row: {
          created_at: string
          customer: string
          description: string
          end_at: string
          id: string
          project_id: string | null
          start_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer?: string
          description?: string
          end_at: string
          id?: string
          project_id?: string | null
          start_at: string
          user_id?: string
        }
        Update: {
          created_at?: string
          customer?: string
          description?: string
          end_at?: string
          id?: string
          project_id?: string | null
          start_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_entries_project_id_user_id_fkey"
            columns: ["project_id", "user_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _apply_mutation: {
        Args: {
          p_actor: string
          p_base_revision: number
          p_data: Json
          p_device: string
          p_entity: string
          p_id: string
          p_key: string
          p_mutation_id: string
          p_op: string
          p_reason: string
          p_tenant: string
        }
        Returns: Json
      }
      apply_device_mutation: {
        Args: {
          p_base_revision: number
          p_data: Json
          p_device: string
          p_entity: string
          p_id: string
          p_key: string
          p_mutation_id: string
          p_op: string
          p_reason?: string
        }
        Returns: Json
      }
      apply_mutation: {
        Args: {
          p_base_revision: number
          p_data: Json
          p_entity: string
          p_id: string
          p_key: string
          p_mutation_id: string
          p_op: string
          p_reason?: string
          p_tenant: string
        }
        Returns: Json
      }
      create_tenant: { Args: { p_name: string }; Returns: string }
      default_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      ritora_account_trial: {
        Args: Record<PropertyKey, never>
        Returns: {
          trial_ends_at: string
          trial_started_at: string
        }[]
      }
      ritora_apply_app_store_transaction: {
        Args: {
          p_environment: string
          p_expires_at: string
          p_grace_expires_at: string
          p_has_renewal: boolean
          p_is_upgraded: boolean
          p_notification: string
          p_original_transaction_id: string
          p_period: string
          p_plan: string
          p_product_id: string
          p_purchased_at: string
          p_renewal_signed_at: string
          p_revoked_at: string
          p_signed_at: string
          p_strict: boolean
          p_transaction_id: string
          p_user: string
          p_will_renew: boolean
        }
        Returns: string
      }
      ritora_assistant_gate: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ritora_confirm_iphone: {
        Args: {
          p_code_hash: string
          p_device_id: string
          p_device_name: string
        }
        Returns: Json
      }
      ritora_create_integration_key: {
        Args: { p_key_hash: string; p_key_prefix: string; p_name: string }
        Returns: Json
      }
      ritora_delete_odometer_correction: {
        Args: { p_id: string; p_vehicle_id: string }
        Returns: undefined
      }
      ritora_delete_trip: { Args: { p_trip_id: string }; Returns: undefined }
      ritora_issue_iphone_code: {
        Args: { p_code_hash: string }
        Returns: string
      }
      ritora_mileage_report: {
        Args: { p_month?: number; p_year: number }
        Returns: {
          business_kilometers: number
          missing_data_count: number
          pending_count: number
          private_kilometers: number
          total_kilometers: number
          trip_count: number
        }[]
      }
      ritora_mileage_report_for: {
        Args: { p_month?: number; p_user: string; p_year: number }
        Returns: {
          business_kilometers: number
          missing_data_count: number
          pending_count: number
          private_kilometers: number
          total_kilometers: number
          trip_count: number
        }[]
      }
      ritora_revoke_integration_key: {
        Args: { p_id: string }
        Returns: boolean
      }
      ritora_unlink_iphone: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      user_owned_tenant_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      user_tenant_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      user_writable_tenant_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      tenant_role: "OWNER" | "EDITOR" | "VIEWER"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      tenant_role: ["OWNER", "EDITOR", "VIEWER"],
    },
  },
} as const
