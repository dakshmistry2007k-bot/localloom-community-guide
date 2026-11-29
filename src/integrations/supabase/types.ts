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
      board_posts: {
        Row: {
          author_id: string
          body: string
          created_at: string
          hold_reason: string | null
          id: string
          image_paths: Json
          kind: string
          links: Json
          neighbourhood_id: string | null
          posting_as: Json | null
          reaction_counts: Json
          rejection_reason: string | null
          reviewed_by: string | null
          status: string
          title: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          hold_reason?: string | null
          id?: string
          image_paths?: Json
          kind: string
          links?: Json
          neighbourhood_id?: string | null
          posting_as?: Json | null
          reaction_counts?: Json
          rejection_reason?: string | null
          reviewed_by?: string | null
          status?: string
          title: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          hold_reason?: string | null
          id?: string
          image_paths?: Json
          kind?: string
          links?: Json
          neighbourhood_id?: string | null
          posting_as?: Json | null
          reaction_counts?: Json
          rejection_reason?: string | null
          reviewed_by?: string | null
          status?: string
          title?: string
        }
        Relationships: []
      }
      business_applications: {
        Row: {
          address: string | null
          admin_reason: string | null
          affiliation: string
          ai_assessment: Json | null
          ai_classification: string | null
          applicant_id: string
          applicant_response: string | null
          category_id: string | null
          created_at: string
          decided_at: string | null
          description: string
          duplicate_of: string | null
          email: string
          employee_count: number
          id: string
          image_paths: Json
          info_request: string | null
          locally_owned: boolean
          name: string
          neighbourhood_id: string | null
          owner_name: string
          ownership_structure: string
          phone: string
          published_business_id: string | null
          registration_info: string | null
          reviewed_by: string | null
          rule_flags: Json
          service_area: string | null
          social: string | null
          status: string
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          admin_reason?: string | null
          affiliation?: string
          ai_assessment?: Json | null
          ai_classification?: string | null
          applicant_id: string
          applicant_response?: string | null
          category_id?: string | null
          created_at?: string
          decided_at?: string | null
          description: string
          duplicate_of?: string | null
          email: string
          employee_count: number
          id?: string
          image_paths?: Json
          info_request?: string | null
          locally_owned: boolean
          name: string
          neighbourhood_id?: string | null
          owner_name: string
          ownership_structure: string
          phone: string
          published_business_id?: string | null
          registration_info?: string | null
          reviewed_by?: string | null
          rule_flags?: Json
          service_area?: string | null
          social?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          admin_reason?: string | null
          affiliation?: string
          ai_assessment?: Json | null
          ai_classification?: string | null
          applicant_id?: string
          applicant_response?: string | null
          category_id?: string | null
          created_at?: string
          decided_at?: string | null
          description?: string
          duplicate_of?: string | null
          email?: string
          employee_count?: number
          id?: string
          image_paths?: Json
          info_request?: string | null
          locally_owned?: boolean
          name?: string
          neighbourhood_id?: string | null
          owner_name?: string
          ownership_structure?: string
          phone?: string
          published_business_id?: string | null
          registration_info?: string | null
          reviewed_by?: string | null
          rule_flags?: Json
          service_area?: string | null
          social?: string | null
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      business_roles: {
        Row: {
          business_id: string
          id: number
          public: boolean
          role: string
          seed_user_id: string
          since: string | null
          verified: boolean
        }
        Insert: {
          business_id: string
          id?: number
          public?: boolean
          role: string
          seed_user_id: string
          since?: string | null
          verified?: boolean
        }
        Update: {
          business_id?: string
          id?: number
          public?: boolean
          role?: string
          seed_user_id?: string
          since?: string | null
          verified?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "business_roles_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          category_id: string | null
          claim_status: string
          data: Json
          id: string
          name: string
          neighbourhood_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          category_id?: string | null
          claim_status?: string
          data: Json
          id: string
          name: string
          neighbourhood_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          claim_status?: string
          data?: Json
          id?: string
          name?: string
          neighbourhood_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "businesses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          id: string
          name: string
        }
        Insert: {
          id: string
          name: string
        }
        Update: {
          id?: string
          name?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          data: Json
          ends: string | null
          event_status: string | null
          id: string
          moderation_status: string | null
          starts: string | null
          title: string
        }
        Insert: {
          data: Json
          ends?: string | null
          event_status?: string | null
          id: string
          moderation_status?: string | null
          starts?: string | null
          title: string
        }
        Update: {
          data?: Json
          ends?: string | null
          event_status?: string | null
          id?: string
          moderation_status?: string | null
          starts?: string | null
          title?: string
        }
        Relationships: []
      }
      moderation_audit: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          detail: Json | null
          id: number
          reason: string | null
          subject_id: string
          subject_kind: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          detail?: Json | null
          id?: number
          reason?: string | null
          subject_id: string
          subject_kind: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          detail?: Json | null
          id?: number
          reason?: string | null
          subject_id?: string
          subject_kind?: string
        }
        Relationships: []
      }
      neighbourhoods: {
        Row: {
          data: Json
          id: string
          name: string
        }
        Insert: {
          data?: Json
          id: string
          name: string
        }
        Update: {
          data?: Json
          id?: string
          name?: string
        }
        Relationships: []
      }
      news_outlets: {
        Row: {
          data: Json
          id: string
          name: string
        }
        Insert: {
          data: Json
          id: string
          name: string
        }
        Update: {
          data?: Json
          id?: string
          name?: string
        }
        Relationships: []
      }
      news_stories: {
        Row: {
          data: Json
          id: string
          outlet_id: string | null
          published: string | null
        }
        Insert: {
          data: Json
          id: string
          outlet_id?: string | null
          published?: string | null
        }
        Update: {
          data?: Json
          id?: string
          outlet_id?: string | null
          published?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_stories_outlet_id_fkey"
            columns: ["outlet_id"]
            isOneToOne: false
            referencedRelation: "news_outlets"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          data: Json
          expires: string | null
          id: string
          issued: string | null
          kind: string | null
          neighbourhood_id: string | null
          resolved: string | null
        }
        Insert: {
          data: Json
          expires?: string | null
          id: string
          issued?: string | null
          kind?: string | null
          neighbourhood_id?: string | null
          resolved?: string | null
        }
        Update: {
          data?: Json
          expires?: string | null
          id?: string
          issued?: string | null
          kind?: string | null
          neighbourhood_id?: string | null
          resolved?: string | null
        }
        Relationships: []
      }
      places: {
        Row: {
          data: Json
          id: string
          name: string
          neighbourhood_id: string | null
        }
        Insert: {
          data?: Json
          id: string
          name: string
          neighbourhood_id?: string | null
        }
        Update: {
          data?: Json
          id?: string
          name?: string
          neighbourhood_id?: string | null
        }
        Relationships: []
      }
      profile_private: {
        Row: {
          email: string | null
          profile_id: string
        }
        Insert: {
          email?: string | null
          profile_id: string
        }
        Update: {
          email?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string
          auth_user_id: string | null
          bio: string | null
          display_name: string
          email: string | null
          id: string
          is_demo: boolean
          joined: string | null
          seed_profile: Json | null
        }
        Insert: {
          account_status?: string
          auth_user_id?: string | null
          bio?: string | null
          display_name: string
          email?: string | null
          id: string
          is_demo?: boolean
          joined?: string | null
          seed_profile?: Json | null
        }
        Update: {
          account_status?: string
          auth_user_id?: string | null
          bio?: string | null
          display_name?: string
          email?: string | null
          id?: string
          is_demo?: boolean
          joined?: string | null
          seed_profile?: Json | null
        }
        Relationships: []
      }
      reactions: {
        Row: {
          created_at: string
          id: number
          kind: string
          target_id: string
          target_kind: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: number
          kind: string
          target_id: string
          target_kind: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          kind?: string
          target_id?: string
          target_kind?: string
          user_id?: string
        }
        Relationships: []
      }
      replies: {
        Row: {
          author_id: string
          created_at: string
          depth: number
          id: string
          links: Json
          parent_reply_id: string | null
          post_id: string
          posting_as: Json | null
          removal_reason: string | null
          status: string
          text: string
        }
        Insert: {
          author_id: string
          created_at?: string
          depth?: number
          id?: string
          links?: Json
          parent_reply_id?: string | null
          post_id: string
          posting_as?: Json | null
          removal_reason?: string | null
          status?: string
          text: string
        }
        Update: {
          author_id?: string
          created_at?: string
          depth?: number
          id?: string
          links?: Json
          parent_reply_id?: string | null
          post_id?: string
          posting_as?: Json | null
          removal_reason?: string | null
          status?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "replies_parent_reply_id_fkey"
            columns: ["parent_reply_id"]
            isOneToOne: false
            referencedRelation: "replies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "replies_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "board_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          id: string
          queue_id: string | null
          reason: string
          reporter_user_id: string
          target_id: string
          target_kind: string
        }
        Insert: {
          created_at?: string
          id?: string
          queue_id?: string | null
          reason: string
          reporter_user_id: string
          target_id: string
          target_kind: string
        }
        Update: {
          created_at?: string
          id?: string
          queue_id?: string | null
          reason?: string
          reporter_user_id?: string
          target_id?: string
          target_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_queue_id_fkey"
            columns: ["queue_id"]
            isOneToOne: false
            referencedRelation: "review_items"
            referencedColumns: ["id"]
          },
        ]
      }
      review_items: {
        Row: {
          business_id: string | null
          decided_at: string | null
          decision_reason: string | null
          details: string | null
          id: string
          kind: string
          proposed: Json | null
          reviewed_by: string | null
          seed: Json | null
          status: string
          submitted_at: string
          submitted_by: string | null
          target_id: string | null
          target_kind: string | null
        }
        Insert: {
          business_id?: string | null
          decided_at?: string | null
          decision_reason?: string | null
          details?: string | null
          id?: string
          kind: string
          proposed?: Json | null
          reviewed_by?: string | null
          seed?: Json | null
          status?: string
          submitted_at?: string
          submitted_by?: string | null
          target_id?: string | null
          target_kind?: string | null
        }
        Update: {
          business_id?: string | null
          decided_at?: string | null
          decision_reason?: string | null
          details?: string | null
          id?: string
          kind?: string
          proposed?: Json | null
          reviewed_by?: string | null
          seed?: Json | null
          status?: string
          submitted_at?: string
          submitted_by?: string | null
          target_id?: string | null
          target_kind?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "review_items_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      seed_user_roles: {
        Row: {
          role: string
          seed_user_id: string
        }
        Insert: {
          role: string
          seed_user_id: string
        }
        Update: {
          role?: string
          seed_user_id?: string
        }
        Relationships: []
      }
      town_settings: {
        Row: {
          data: Json
          id: string
          name: string
        }
        Insert: {
          data?: Json
          id: string
          name: string
        }
        Update: {
          data?: Json
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_decide: {
        Args: { _decision: string; _item_id: string; _reason: string }
        Returns: undefined
      }
      admin_decide_application: {
        Args: { _decision: string; _id: string; _reason: string }
        Returns: string
      }
      admin_edit_business: {
        Args: { _business_id: string; _changes: Json }
        Returns: undefined
      }
      admin_moderate_post: {
        Args: { _decision: string; _post_id: string; _reason: string }
        Returns: undefined
      }
      admin_moderate_reply: {
        Args: { _decision: string; _reason: string; _reply_id: string }
        Returns: undefined
      }
      apply_business_changes: {
        Args: {
          _actor: string
          _business_id: string
          _changes: Json
          _source: string
        }
        Returns: undefined
      }
      current_profile_id: { Args: never; Returns: string }
      editable_business_field: { Args: { _key: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      image_is_public: { Args: { _name: string }; Returns: boolean }
      is_admin: { Args: never; Returns: boolean }
      is_verified_owner: { Args: { _business_id: string }; Returns: boolean }
      link_demo_account: {
        Args: { _demo_id: string; _uid: string }
        Returns: undefined
      }
      link_verified_imported_profile: {
        Args: { _email: string; _uid: string }
        Returns: string
      }
      react_to_post: {
        Args: { _kind: string; _post_id: string }
        Returns: Json
      }
      record_application_assessment: {
        Args: {
          _assessment: Json
          _classification: string
          _flags: Json
          _id: string
        }
        Returns: string
      }
      report_content: {
        Args: { _reason: string; _target_id: string; _target_kind: string }
        Returns: string
      }
      require_admin: { Args: never; Returns: string }
      require_profile: { Args: never; Returns: string }
      respond_to_application: {
        Args: { _id: string; _message: string }
        Returns: undefined
      }
      submit_business_application: { Args: { _p: Json }; Returns: string }
      submit_business_edit: {
        Args: { _business_id: string; _changes: Json; _note: string }
        Returns: Json
      }
      submit_claim: {
        Args: { _business_id: string; _details: string }
        Returns: string
      }
      submit_correction: {
        Args: { _business_id: string; _details: string }
        Returns: string
      }
      submit_post: {
        Args: {
          _body: string
          _kind: string
          _neighbourhood: string
          _title: string
        }
        Returns: string
      }
      submit_post_with_images: {
        Args: {
          _body: string
          _images: Json
          _kind: string
          _neighbourhood: string
          _title: string
        }
        Returns: string
      }
      submit_reply: {
        Args: { _parent_reply_id: string; _post_id: string; _text: string }
        Returns: string
      }
      valid_image_paths: {
        Args: { _paths: Json; _uid: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "resident"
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
      app_role: ["admin", "moderator", "resident"],
    },
  },
} as const
