export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      customer_history: {
        Row: {
          created_at: string
          customer_id: string
          description: string
          id: number
          points: number
          type: "earned" | "redeemed"
        }
        Insert: {
          created_at?: string
          customer_id: string
          description: string
          id?: number
          points: number
          type: "earned" | "redeemed"
        }
        Update: {
          created_at?: string
          customer_id?: string
          description?: string
          id?: number
          points?: number
          type?: "earned" | "redeemed"
        }
        Relationships: []
      }
      customers: {
        Row: {
          cpf: string | null
          created_at: string
          email: string | null
          id: string
          loyalty_card: string | null
          name: string
          phone: string | null
          points: number
        }
        Insert: {
          cpf?: string | null
          created_at?: string
          email?: string | null
          id?: string
          loyalty_card?: string | null
          name: string
          phone?: string | null
          points?: number
        }
        Update: {
          cpf?: string | null
          created_at?: string
          email?: string | null
          id?: string
          loyalty_card?: string | null
          name?: string
          phone?: string | null
          points?: number
        }
        Relationships: []
      }
      prizes: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          name: string
          points_required: number
          stock: number
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          points_required: number
          stock: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          points_required?: number
          stock?: number
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          created_at: string
          id: string
          image_url: string | null
          name: string
          price: number
          stock: number
        }
        Insert: {
          category: string
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          price: number
          stock: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          price?: number
          stock?: number
        }
        Relationships: []
      }
      sale_items: {
        Row: {
          id: number
          price_at_sale: number
          product_id: string
          quantity: number
          sale_id: string
        }
        Insert: {
          id?: number
          price_at_sale: number
          product_id: string
          quantity: number
          sale_id: string
        }
        Update: {
          id?: number
          price_at_sale?: number
          product_id?: string
          quantity?: number
          sale_id?: string
        }
        Relationships: []
      }
      sales: {
        Row: {
          attendant_id: string
          created_at: string
          customer_id: string | null
          id: string
          payment_method: string
          points_generated: number
          total: number
        }
        Insert: {
          attendant_id: string
          created_at?: string
          customer_id?: string | null
          id?: string
          payment_method: string
          points_generated: number
          total: number
        }
        Update: {
          attendant_id?: string
          created_at?: string
          customer_id?: string | null
          id?: string
          payment_method?: string
          points_generated?: number
          total?: number
        }
        Relationships: []
      }
      settings: {
        Row: {
          id: number
          business_name: string | null
          business_cnpj: string | null
          business_address: string | null
          card_prefix: string | null
          card_start_range: number | null
          card_end_range: number | null
        }
        Insert: {
          id: number
          business_name?: string | null
          business_cnpj?: string | null
          business_address?: string | null
          card_prefix?: string | null
          card_start_range?: number | null
          card_end_range?: number | null
        }
        Update: {
          id?: number
          business_name?: string | null
          business_cnpj?: string | null
          business_address?: string | null
          card_prefix?: string | null
          card_start_range?: number | null
          card_end_range?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_sale: {
        Args: {
          p_attendant_id: string
          p_customer_id: string | null
          p_payment_method: string
          p_cart_items: Json
        }
        Returns: undefined
      }
      redeem_prize: {
        Args: {
          p_customer_id: string
          p_prize_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
