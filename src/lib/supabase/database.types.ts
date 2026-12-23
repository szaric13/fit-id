export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      body_measurements: {
        Row: {
          confidence: string;
          created_at: string;
          id: string;
          measured_at: string;
          measurement_type: string;
          source: string;
          unit: string;
          updated_at: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          confidence: string;
          created_at?: string;
          id?: string;
          measured_at?: string;
          measurement_type: string;
          source?: string;
          unit?: string;
          updated_at?: string;
          user_id?: string;
          value: number;
        };
        Update: {
          confidence?: string;
          created_at?: string;
          id?: string;
          measured_at?: string;
          measurement_type?: string;
          source?: string;
          unit?: string;
          updated_at?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [];
      };
      body_profiles: {
        Row: {
          created_at: string;
          height_cm: number | null;
          preferred_comfort: string | null;
          preferred_fit: string | null;
          updated_at: string;
          user_id: string;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          height_cm?: number | null;
          preferred_comfort?: string | null;
          preferred_fit?: string | null;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number | null;
        };
        Update: {
          created_at?: string;
          height_cm?: number | null;
          preferred_comfort?: string | null;
          preferred_fit?: string | null;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          created_at: string;
          id: string;
          is_demo: boolean;
          name: string;
          slug: string;
          status: string;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_demo?: boolean;
          name: string;
          slug: string;
          status?: string;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_demo?: boolean;
          name?: string;
          slug?: string;
          status?: string;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      fit_feedback: {
        Row: {
          created_at: string;
          id: string;
          outcome: string;
          product_id: string;
          size_label: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          outcome: string;
          product_id: string;
          size_label: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          outcome?: string;
          product_id?: string;
          size_label?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fit_feedback_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      fit_recommendations: {
        Row: {
          confidence: string | null;
          created_at: string;
          explanation: NonNullable<Json>;
          id: string;
          product_id: string;
          recommended_size: string | null;
          rules_version: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          confidence?: string | null;
          created_at?: string;
          explanation?: NonNullable<Json>;
          id?: string;
          product_id: string;
          recommended_size?: string | null;
          rules_version: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          confidence?: string | null;
          created_at?: string;
          explanation?: NonNullable<Json>;
          id?: string;
          product_id?: string;
          recommended_size?: string | null;
          rules_version?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fit_recommendations_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          allows_try_on: boolean;
          alt: string;
          id: string;
          image_url: string;
          position: number;
          product_id: string;
          rights: string;
        };
        ComputedFields: never;
        Insert: {
          allows_try_on?: boolean;
          alt: string;
          id?: string;
          image_url: string;
          position?: number;
          product_id: string;
          rights: string;
        };
        Update: {
          allows_try_on?: boolean;
          alt?: string;
          id?: string;
          image_url?: string;
          position?: number;
          product_id?: string;
          rights?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_measurements: {
        Row: {
          measurement_type: string;
          unit: string;
          value: number;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          measurement_type: string;
          unit?: string;
          value: number;
          variant_id: string;
        };
        Update: {
          measurement_type?: string;
          unit?: string;
          value?: number;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_measurements_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          availability: string;
          color: string | null;
          created_at: string;
          currency: string | null;
          id: string;
          is_active: boolean;
          position: number;
          price: number | null;
          product_id: string;
          size_label: string;
          sku: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          availability?: string;
          color?: string | null;
          created_at?: string;
          currency?: string | null;
          id?: string;
          is_active?: boolean;
          position?: number;
          price?: number | null;
          product_id: string;
          size_label: string;
          sku: string;
          updated_at?: string;
        };
        Update: {
          availability?: string;
          color?: string | null;
          created_at?: string;
          currency?: string | null;
          id?: string;
          is_active?: boolean;
          position?: number;
          price?: number | null;
          product_id?: string;
          size_label?: string;
          sku?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          brand_id: string;
          category: string;
          created_at: string;
          cut: string | null;
          department: string;
          description: string | null;
          external_product_id: string;
          id: string;
          is_active: boolean;
          last_synced_at: string;
          market: string;
          material: string | null;
          name: string;
          product_url: string | null;
          source: string;
          source_updated_at: string | null;
          stretch: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          brand_id: string;
          category: string;
          created_at?: string;
          cut?: string | null;
          department: string;
          description?: string | null;
          external_product_id: string;
          id?: string;
          is_active?: boolean;
          last_synced_at?: string;
          market: string;
          material?: string | null;
          name: string;
          product_url?: string | null;
          source: string;
          source_updated_at?: string | null;
          stretch?: string | null;
          updated_at?: string;
        };
        Update: {
          brand_id?: string;
          category?: string;
          created_at?: string;
          cut?: string | null;
          department?: string;
          description?: string | null;
          external_product_id?: string;
          id?: string;
          is_active?: boolean;
          last_synced_at?: string;
          market?: string;
          material?: string | null;
          name?: string;
          product_url?: string | null;
          source?: string;
          source_updated_at?: string | null;
          stretch?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          units: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name?: string | null;
          units?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          units?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      sync_jobs: {
        Row: {
          brand_id: string | null;
          deactivated_count: number;
          error_summary: string | null;
          finished_at: string;
          id: string;
          market: string;
          products_count: number;
          source: string;
          started_at: string;
          status: string;
          variants_count: number;
        };
        ComputedFields: never;
        Insert: {
          brand_id?: string | null;
          deactivated_count?: number;
          error_summary?: string | null;
          finished_at?: string;
          id?: string;
          market: string;
          products_count?: number;
          source: string;
          started_at?: string;
          status: string;
          variants_count?: number;
        };
        Update: {
          brand_id?: string | null;
          deactivated_count?: number;
          error_summary?: string | null;
          finished_at?: string;
          id?: string;
          market?: string;
          products_count?: number;
          source?: string;
          started_at?: string;
          status?: string;
          variants_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sync_jobs_brand_id_fkey";
            columns: ["brand_id"];
            isOneToOne: false;
            referencedRelation: "brands";
            referencedColumns: ["id"];
          },
        ];
      };
      try_on_sessions: {
        Row: {
          brand_name: string;
          created_at: string;
          error_code: string | null;
          finished_at: string | null;
          id: string;
          is_demo: boolean;
          kept: boolean;
          product_id: string | null;
          product_name: string;
          provider: string;
          provider_job: string | null;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          brand_name: string;
          created_at?: string;
          error_code?: string | null;
          finished_at?: string | null;
          id?: string;
          is_demo: boolean;
          kept?: boolean;
          product_id?: string | null;
          product_name: string;
          provider: string;
          provider_job?: string | null;
          status?: string;
          user_id: string;
        };
        Update: {
          brand_name?: string;
          created_at?: string;
          error_code?: string | null;
          finished_at?: string | null;
          id?: string;
          is_demo?: boolean;
          kept?: boolean;
          product_id?: string | null;
          product_name?: string;
          provider?: string;
          provider_job?: string | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "try_on_sessions_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      try_on_settings: {
        Row: {
          daily_total_limit: number;
          daily_user_limit: number;
          enabled: boolean;
          id: boolean;
        };
        ComputedFields: never;
        Insert: {
          daily_total_limit?: number;
          daily_user_limit?: number;
          enabled?: boolean;
          id?: boolean;
        };
        Update: {
          daily_total_limit?: number;
          daily_user_limit?: number;
          enabled?: boolean;
          id?: boolean;
        };
        Relationships: [];
      };
      try_on_usage: {
        Row: {
          day: string;
          used: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          day: string;
          used: number;
          user_id: string;
        };
        Update: {
          day?: string;
          used?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      user_consents: {
        Row: {
          consent_type: string;
          granted_at: string;
          id: string;
          user_id: string;
          version: string;
          withdrawn_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          consent_type: string;
          granted_at?: string;
          id?: string;
          user_id: string;
          version: string;
          withdrawn_at?: string | null;
        };
        Update: {
          consent_type?: string;
          granted_at?: string;
          id?: string;
          user_id?: string;
          version?: string;
          withdrawn_at?: string | null;
        };
        Relationships: [];
      };
      wardrobe_items: {
        Row: {
          brand_name: string | null;
          category: string;
          color: string | null;
          created_at: string;
          fit_feedback: string | null;
          id: string;
          is_demo: boolean;
          name: string;
          note: string | null;
          product_id: string | null;
          purchased_at: string | null;
          size_label: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          brand_name?: string | null;
          category: string;
          color?: string | null;
          created_at?: string;
          fit_feedback?: string | null;
          id?: string;
          is_demo?: boolean;
          name: string;
          note?: string | null;
          product_id?: string | null;
          purchased_at?: string | null;
          size_label: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          brand_name?: string | null;
          category?: string;
          color?: string | null;
          created_at?: string;
          fit_feedback?: string | null;
          id?: string;
          is_demo?: boolean;
          name?: string;
          note?: string | null;
          product_id?: string | null;
          purchased_at?: string | null;
          size_label?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wardrobe_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      wishlist_items: {
        Row: {
          brand_name: string;
          created_at: string;
          id: string;
          is_demo: boolean;
          product_id: string;
          product_name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          brand_name: string;
          created_at?: string;
          id?: string;
          is_demo?: boolean;
          product_id: string;
          product_name: string;
          user_id?: string;
        };
        Update: {
          brand_name?: string;
          created_at?: string;
          id?: string;
          is_demo?: boolean;
          product_id?: string;
          product_name?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      can_write_try_on_file: { Args: { p_name: string }; Returns: boolean };
      catalog_facets: {
        Args: { p_market: string };
        Returns: {
          colors: string[];
          currency: string;
          sizes: string[];
        }[];
      };
      delete_own_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      expired_try_on_files: {
        Args: Record<PropertyKey, never>;
        Returns: {
          name: string;
        }[];
      };
      grant_try_on_consent: { Args: { p_version: string }; Returns: undefined };
      import_catalog: {
        Args: {
          p_brand: string;
          p_deactivate_missing?: boolean;
          p_market: string;
          p_products: Json;
        };
        Returns: Json;
      };
      is_own_try_on_file: { Args: { p_name: string }; Returns: boolean };
      search_products: {
        Args: {
          p_brand?: string;
          p_category?: string;
          p_color?: string;
          p_cut?: string;
          p_department?: string;
          p_in_stock?: boolean;
          p_limit?: number;
          p_market: string;
          p_max_price?: number;
          p_offset?: number;
          p_size?: string;
          p_sort?: string;
        };
        Returns: {
          brand_name: string;
          category: string;
          currency: string;
          id: string;
          image_alt: string;
          image_url: string;
          in_stock: boolean;
          is_demo: boolean;
          name: string;
          price_from: number;
          price_to: number;
          total_count: number;
        }[];
      };
      set_marketing_consent: {
        Args: { p_granted: boolean; p_version: string };
        Returns: undefined;
      };
      start_try_on: {
        Args: { p_product_id: string; p_provider: string };
        Returns: string;
      };
      withdraw_try_on_consent: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
