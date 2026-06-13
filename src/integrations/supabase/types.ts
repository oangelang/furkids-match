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
  public: {
    Tables: {
      admin_allowlist: {
        Row: {
          created_at: string
          email: string
        }
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      adopter_profiles: {
        Row: {
          created_at: string
          email: string
          last_link_sent_at: string | null
          profile: Json
          resume_token: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          last_link_sent_at?: string | null
          profile?: Json
          resume_token?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          last_link_sent_at?: string | null
          profile?: Json
          resume_token?: string
          updated_at?: string
        }
        Relationships: []
      }
      applications: {
        Row: {
          adopter_profile: Json
          created_at: string
          email: string
          full_name: string
          id: string
          message: string | null
          pet_id: string | null
          pet_name: string | null
          phone: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewed_by_email: string | null
          status: Database["public"]["Enums"]["application_status"]
          status_history: Json
          type: Database["public"]["Enums"]["application_type"]
          user_id: string | null
        }
        Insert: {
          adopter_profile?: Json
          created_at?: string
          email: string
          full_name: string
          id?: string
          message?: string | null
          pet_id?: string | null
          pet_name?: string | null
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewed_by_email?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          status_history?: Json
          type: Database["public"]["Enums"]["application_type"]
          user_id?: string | null
        }
        Update: {
          adopter_profile?: Json
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          message?: string | null
          pet_id?: string | null
          pet_name?: string | null
          phone?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewed_by_email?: string | null
          status?: Database["public"]["Enums"]["application_status"]
          status_history?: Json
          type?: Database["public"]["Enums"]["application_type"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_photos: {
        Row: {
          created_at: string
          id: string
          pet_id: string
          position: number
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          pet_id: string
          position?: number
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          pet_id?: string
          position?: number
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_photos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          adopted: boolean
          adopted_at: string | null
          age_label: string | null
          age_years: number | null
          bio: string | null
          birth_date: string | null
          bonded_with: string | null
          breed: string | null
          cover_photo: string | null
          created_at: string
          energy: number | null
          good_with_cats: boolean
          good_with_dogs: boolean
          good_with_kids: boolean
          id: string
          intake_date: string | null
          location: string | null
          long_bio: string | null
          medical: string | null
          name: string
          neutered: boolean
          owner_experience: boolean
          published: boolean
          sex: string | null
          species: Database["public"]["Enums"]["pet_species"]
          story: string | null
          updated_at: string
          vaccinated: boolean
          weight_kg: number | null
        }
        Insert: {
          adopted?: boolean
          adopted_at?: string | null
          age_label?: string | null
          age_years?: number | null
          bio?: string | null
          birth_date?: string | null
          bonded_with?: string | null
          breed?: string | null
          cover_photo?: string | null
          created_at?: string
          energy?: number | null
          good_with_cats?: boolean
          good_with_dogs?: boolean
          good_with_kids?: boolean
          id?: string
          intake_date?: string | null
          location?: string | null
          long_bio?: string | null
          medical?: string | null
          name: string
          neutered?: boolean
          owner_experience?: boolean
          published?: boolean
          sex?: string | null
          species?: Database["public"]["Enums"]["pet_species"]
          story?: string | null
          updated_at?: string
          vaccinated?: boolean
          weight_kg?: number | null
        }
        Update: {
          adopted?: boolean
          adopted_at?: string | null
          age_label?: string | null
          age_years?: number | null
          bio?: string | null
          birth_date?: string | null
          bonded_with?: string | null
          breed?: string | null
          cover_photo?: string | null
          created_at?: string
          energy?: number | null
          good_with_cats?: boolean
          good_with_dogs?: boolean
          good_with_kids?: boolean
          id?: string
          intake_date?: string | null
          location?: string | null
          long_bio?: string | null
          medical?: string | null
          name?: string
          neutered?: boolean
          owner_experience?: boolean
          published?: boolean
          sex?: string | null
          species?: Database["public"]["Enums"]["pet_species"]
          story?: string | null
          updated_at?: string
          vaccinated?: boolean
          weight_kg?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      application_status:
        | "new"
        | "reviewing"
        | "in_trial"
        | "approved"
        | "rejected"
        | "archived"
      application_type: "adopt" | "foster"
      pet_species: "dog" | "cat"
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
      app_role: ["admin", "user"],
      application_status: [
        "new",
        "reviewing",
        "in_trial",
        "approved",
        "rejected",
        "archived",
      ],
      application_type: ["adopt", "foster"],
      pet_species: ["dog", "cat"],
    },
  },
} as const
