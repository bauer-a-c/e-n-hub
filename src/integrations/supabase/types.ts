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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          key: string
          updated_at: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      attendance: {
        Row: {
          archived_at: string | null
          attended: number
          company_id: string | null
          created_at: string | null
          created_by: string | null
          created_by_initials: string | null
          created_by_org: string | null
          event_id: string
          id: string
          no_company_type: string | null
          registered: number
          updated_at: string | null
          updated_by: string | null
          updated_by_initials: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          attended?: number
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          event_id: string
          id?: string
          no_company_type?: string | null
          registered?: number
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
        }
        Update: {
          archived_at?: string | null
          attended?: number
          company_id?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          event_id?: string
          id?: string
          no_company_type?: string | null
          registered?: number
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string | null
          changed_at: string | null
          changed_by: string | null
          id: number
          new_data: Json | null
          old_data: Json | null
          row_id: string | null
          table_name: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          changed_at?: string | null
          changed_by?: string | null
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string | null
          table_name?: string | null
        }
        Update: {
          action?: string | null
          changed_at?: string | null
          changed_by?: string | null
          id?: number
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string | null
          table_name?: string | null
        }
        Relationships: []
      }
      companies: {
        Row: {
          archived_at: string | null
          city: string
          company_no: string
          coop_agreement: boolean | null
          coop_date: string | null
          coop_link: string | null
          created_at: string | null
          created_by: string | null
          created_by_initials: string | null
          created_by_org: string | null
          id: string
          industry: string
          name: string
          org_type: string
          place: string | null
          size: string
          status: string
          updated_at: string | null
          updated_by: string | null
          updated_by_initials: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          city: string
          company_no?: string
          coop_agreement?: boolean | null
          coop_date?: string | null
          coop_link?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          id?: string
          industry: string
          name: string
          org_type: string
          place?: string | null
          size: string
          status?: string
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          website?: string | null
        }
        Update: {
          archived_at?: string | null
          city?: string
          company_no?: string
          coop_agreement?: boolean | null
          coop_date?: string | null
          coop_link?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          id?: string
          industry?: string
          name?: string
          org_type?: string
          place?: string | null
          size?: string
          status?: string
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          website?: string | null
        }
        Relationships: []
      }
      events: {
        Row: {
          archived_at: string | null
          billing: Json | null
          cooperation_company_ids: string[]
          created_at: string | null
          created_by: string | null
          created_by_initials: string | null
          created_by_org: string | null
          date_from: string
          date_to: string | null
          districts: string[] | null
          event_mode: string | null
          feedback_link: string | null
          format: string | null
          id: string
          kind: string
          location: string | null
          notes: string | null
          organizer_company_id: string | null
          organizer_company_ids: string[]
          partner_org_id: string | null
          partner_org_ids: string[]
          reached_estimate: number | null
          responsible_initials: string[]
          run_no: number | null
          satisfaction: number | null
          signature_list_url: string | null
          sub_item: string | null
          title: string
          topic: string | null
          updated_at: string | null
          updated_by: string | null
          updated_by_initials: string | null
          work_package: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          billing?: Json | null
          cooperation_company_ids?: string[]
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          date_from: string
          date_to?: string | null
          districts?: string[] | null
          event_mode?: string | null
          feedback_link?: string | null
          format?: string | null
          id?: string
          kind: string
          location?: string | null
          notes?: string | null
          organizer_company_id?: string | null
          organizer_company_ids?: string[]
          partner_org_id?: string | null
          partner_org_ids?: string[]
          reached_estimate?: number | null
          responsible_initials?: string[]
          run_no?: number | null
          satisfaction?: number | null
          signature_list_url?: string | null
          sub_item?: string | null
          title: string
          topic?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          work_package?: string | null
        }
        Update: {
          archived_at?: string | null
          billing?: Json | null
          cooperation_company_ids?: string[]
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          date_from?: string
          date_to?: string | null
          districts?: string[] | null
          event_mode?: string | null
          feedback_link?: string | null
          format?: string | null
          id?: string
          kind?: string
          location?: string | null
          notes?: string | null
          organizer_company_id?: string | null
          organizer_company_ids?: string[]
          partner_org_id?: string | null
          partner_org_ids?: string[]
          reached_estimate?: number | null
          responsible_initials?: string[]
          run_no?: number | null
          satisfaction?: number | null
          signature_list_url?: string | null
          sub_item?: string | null
          title?: string
          topic?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          work_package?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_organizer_company_id_fkey"
            columns: ["organizer_company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_partner_org_id_fkey"
            columns: ["partner_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      kpi_targets: {
        Row: {
          code: string
          data_label: string | null
          kind: string
          name: string
          sort: number | null
          target: number
        }
        ComputedFields: never
        Insert: {
          code: string
          data_label?: string | null
          kind: string
          name: string
          sort?: number | null
          target?: number
        }
        Update: {
          code?: string
          data_label?: string | null
          kind?: string
          name?: string
          sort?: number | null
          target?: number
        }
        Relationships: []
      }
      newsletter_issues: {
        Row: {
          archived_at: string | null
          article_limit: number
          closed_at: string | null
          created_at: string | null
          created_by: string | null
          created_by_initials: string | null
          created_by_org: string | null
          deadline: string | null
          id: string
          name: string
          period_from: string
          period_to: string
          reminder_sent_at: string | null
          snapshot: NonNullable<Json>
          sort_order: number
          updated_at: string | null
          updated_by: string | null
          updated_by_initials: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          article_limit?: number
          closed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          deadline?: string | null
          id?: string
          name?: string
          period_from?: string
          period_to?: string
          reminder_sent_at?: string | null
          snapshot?: NonNullable<Json>
          sort_order?: number
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
        }
        Update: {
          archived_at?: string | null
          article_limit?: number
          closed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          deadline?: string | null
          id?: string
          name?: string
          period_from?: string
          period_to?: string
          reminder_sent_at?: string | null
          snapshot?: NonNullable<Json>
          sort_order?: number
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
        }
        Relationships: []
      }
      newsletter_items: {
        Row: {
          additional_info: string
          archived_at: string | null
          category: string
          comments: string
          created_at: string | null
          created_by: string | null
          created_by_initials: string | null
          created_by_org: string | null
          end_date: string | null
          end_time: string | null
          graphic_path_or_note: string
          graphic_status: string
          id: string
          issue_id: string | null
          location: string
          start_date: string | null
          start_time: string | null
          status: string
          target_url: string
          teaser_text: string
          title: string
          updated_at: string | null
          updated_by: string | null
          updated_by_initials: string | null
        }
        ComputedFields: never
        Insert: {
          additional_info?: string
          archived_at?: string | null
          category: string
          comments?: string
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          end_date?: string | null
          end_time?: string | null
          graphic_path_or_note?: string
          graphic_status?: string
          id?: string
          issue_id?: string | null
          location?: string
          start_date?: string | null
          start_time?: string | null
          status?: string
          target_url?: string
          teaser_text?: string
          title: string
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
        }
        Update: {
          additional_info?: string
          archived_at?: string | null
          category?: string
          comments?: string
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          end_date?: string | null
          end_time?: string | null
          graphic_path_or_note?: string
          graphic_status?: string
          id?: string
          issue_id?: string | null
          location?: string
          start_date?: string | null
          start_time?: string | null
          status?: string
          target_url?: string
          teaser_text?: string
          title?: string
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "newsletter_items_issue_id_fkey"
            columns: ["issue_id"]
            isOneToOne: false
            referencedRelation: "newsletter_issues"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          created_at: string | null
          from_user: string
          id: string
          message: string
          read_at: string | null
          to_user: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          from_user?: string
          id?: string
          message: string
          read_at?: string | null
          to_user: string
        }
        Update: {
          created_at?: string | null
          from_user?: string
          id?: string
          message?: string
          read_at?: string | null
          to_user?: string
        }
        Relationships: []
      }
      option_lists: {
        Row: {
          active: boolean | null
          id: string
          list_key: string
          sort: number | null
          value: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          id?: string
          list_key: string
          sort?: number | null
          value: string
        }
        Update: {
          active?: boolean | null
          id?: string
          list_key?: string
          sort?: number | null
          value?: string
        }
        Relationships: []
      }
      organizations: {
        Row: {
          active: boolean
          code: string
          id: string
          name: string
          sort: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          id?: string
          name: string
          sort?: number | null
        }
        Update: {
          active?: boolean
          code?: string
          id?: string
          name?: string
          sort?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          dashboard_layout: Json | null
          email: string | null
          full_name: string | null
          id: string
          initials: string | null
          last_seen_at: string | null
          org_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          dashboard_layout?: Json | null
          email?: string | null
          full_name?: string | null
          id: string
          initials?: string | null
          last_seen_at?: string | null
          org_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          dashboard_layout?: Json | null
          email?: string | null
          full_name?: string | null
          id?: string
          initials?: string | null
          last_seen_at?: string | null
          org_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          archived_at: string | null
          company_ids: string[]
          company_text: string | null
          created_at: string | null
          created_by: string | null
          created_by_initials: string | null
          created_by_org: string | null
          description: string | null
          funding: number | null
          id: string
          kind: string
          partner_org_id: string | null
          partner_org_ids: string[]
          report_date: string
          responsible_initials: string[]
          sub_item: string | null
          title: string
          trigger_activity_id: string | null
          trigger_activity_text: string | null
          trigger_activity_type: string | null
          update_note: string | null
          updated_at: string | null
          updated_by: string | null
          updated_by_initials: string | null
          work_package: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          company_ids?: string[]
          company_text?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          description?: string | null
          funding?: number | null
          id?: string
          kind: string
          partner_org_id?: string | null
          partner_org_ids?: string[]
          report_date?: string
          responsible_initials?: string[]
          sub_item?: string | null
          title: string
          trigger_activity_id?: string | null
          trigger_activity_text?: string | null
          trigger_activity_type?: string | null
          update_note?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          work_package?: string | null
        }
        Update: {
          archived_at?: string | null
          company_ids?: string[]
          company_text?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          description?: string | null
          funding?: number | null
          id?: string
          kind?: string
          partner_org_id?: string | null
          partner_org_ids?: string[]
          report_date?: string
          responsible_initials?: string[]
          sub_item?: string | null
          title?: string
          trigger_activity_id?: string | null
          trigger_activity_text?: string | null
          trigger_activity_type?: string | null
          update_note?: string | null
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          work_package?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_partner_org_id_fkey"
            columns: ["partner_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      regional_values: {
        Row: {
          as_of: string | null
          code: string
          data_label: string | null
          id: string
          source: string | null
          value: number
          year: number
        }
        ComputedFields: never
        Insert: {
          as_of?: string | null
          code: string
          data_label?: string | null
          id?: string
          source?: string | null
          value: number
          year: number
        }
        Update: {
          as_of?: string | null
          code?: string
          data_label?: string | null
          id?: string
          source?: string | null
          value?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "regional_values_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "kpi_targets"
            referencedColumns: ["code"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visits: {
        Row: {
          archived_at: string | null
          company_id: string
          contact_role: string | null
          created_at: string | null
          created_by: string | null
          created_by_initials: string | null
          created_by_org: string | null
          feedback: string | null
          follow_up_date: string | null
          id: string
          in_workshop: boolean
          intent: string
          notes: string | null
          offer_interest: string | null
          partner_org_id: string | null
          partner_org_ids: string[]
          responsible_initials: string[]
          sub_item: string | null
          topics: string[]
          updated_at: string | null
          updated_by: string | null
          updated_by_initials: string | null
          visit_date: string
          work_package: string | null
          workshop_id: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          company_id: string
          contact_role?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          feedback?: string | null
          follow_up_date?: string | null
          id?: string
          in_workshop?: boolean
          intent: string
          notes?: string | null
          offer_interest?: string | null
          partner_org_id?: string | null
          partner_org_ids?: string[]
          responsible_initials?: string[]
          sub_item?: string | null
          topics?: string[]
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          visit_date: string
          work_package?: string | null
          workshop_id?: string | null
        }
        Update: {
          archived_at?: string | null
          company_id?: string
          contact_role?: string | null
          created_at?: string | null
          created_by?: string | null
          created_by_initials?: string | null
          created_by_org?: string | null
          feedback?: string | null
          follow_up_date?: string | null
          id?: string
          in_workshop?: boolean
          intent?: string
          notes?: string | null
          offer_interest?: string | null
          partner_org_id?: string | null
          partner_org_ids?: string[]
          responsible_initials?: string[]
          sub_item?: string | null
          topics?: string[]
          updated_at?: string | null
          updated_by?: string | null
          updated_by_initials?: string | null
          visit_date?: string
          work_package?: string | null
          workshop_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visits_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_partner_org_id_fkey"
            columns: ["partner_org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_edit: {
        Args: { _created_by: string; _org: string }
        Returns: boolean
      }
      close_newsletter_issue: {
        Args: { _issue_id: string }
        Returns: undefined
      }
      close_newsletter_issue_moving: {
        Args: {
          _issue_id: string
          _move_item_ids: string[]
          _target_issue_id: string
        }
        Returns: undefined
      }
      create_deadlined_newsletter_issue: {
        Args: { _deadline: string; _name: string }
        Returns: string
      }
      create_limited_newsletter_issue: {
        Args: { _deadline: string; _limit: number; _name: string }
        Returns: string
      }
      create_named_newsletter_issue: {
        Args: { _name: string }
        Returns: string
      }
      create_newsletter_issue: {
        Args: { _from: string; _item_ids: string[]; _to: string }
        Returns: string
      }
      current_org: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_lead: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_newsletter_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      merge_companies: {
        Args: { _source: string; _target: string }
        Returns: undefined
      }
      move_newsletter_item: {
        Args: { _item_id: string; _target_issue_id: string }
        Returns: undefined
      }
      newsletter_accepts_contributions: {
        Args: { _issue_id: string }
        Returns: boolean
      }
      newsletter_reminder_date: { Args: { _deadline: string }; Returns: string }
      reject_pending_company: {
        Args: { _source: string; _target?: string }
        Returns: undefined
      }
      reopen_newsletter_issue: {
        Args: { _issue_id: string }
        Returns: undefined
      }
      reorder_newsletter_issue: {
        Args: { _direction: number; _issue_id: string }
        Returns: undefined
      }
      send_newsletter_deadline_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      set_newsletter_issue_limit: {
        Args: { _issue_id: string; _limit: number }
        Returns: undefined
      }
      update_newsletter_issue: {
        Args: { _deadline: string; _issue_id: string; _name: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "lead_admin"
        | "partner_admin"
        | "partner_user"
        | "project_lead"
        | "newsletter_admin"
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
      app_role: [
        "lead_admin",
        "partner_admin",
        "partner_user",
        "project_lead",
        "newsletter_admin",
      ],
    },
  },
} as const
