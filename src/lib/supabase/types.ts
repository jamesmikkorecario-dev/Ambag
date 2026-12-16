
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "budgets": {
                  Row: {
                    "amount": number,"category": string,"group_id": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category": string,"group_id": string,"id"?: string
                  }
                  Update: {
                    "amount"?: number,"category"?: string,"group_id"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "budgets_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"dues": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string,"due_on": string | null,"group_id": string,"id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string,"due_on"?: string | null,"group_id": string,"id"?: string,"title": string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string,"due_on"?: string | null,"group_id"?: string,"id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dues_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"dues_payments": {
                  Row: {
                    "created_at": string,"dues_id": string,"group_id": string,"id": string,"member_id": string,"paid_on": string,"recorded_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dues_id": string,"group_id": string,"id"?: string,"member_id": string,"paid_on"?: string,"recorded_by"?: string
                  }
                  Update: {
                    "created_at"?: string,"dues_id"?: string,"group_id"?: string,"id"?: string,"member_id"?: string,"paid_on"?: string,"recorded_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dues_payments_group_id_dues_id_fkey"
      columns: ["group_id","dues_id"]
isOneToOne: false
      referencedRelation: "dues"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "dues_payments_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "dues_payments_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    }
                  ]
                },"expense_item_members": {
                  Row: {
                    "group_id": string,"item_id": string,"member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "group_id": string,"item_id": string,"member_id": string
                  }
                  Update: {
                    "group_id"?: string,"item_id"?: string,"member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expense_item_members_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "expense_item_members_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    },{
      foreignKeyName: "expense_item_members_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "expense_items"
      referencedColumns: ["id"]
    }
                  ]
                },"expense_items": {
                  Row: {
                    "amount": number,"expense_id": string,"id": string,"label": string,"qty": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"expense_id": string,"id"?: string,"label": string,"qty"?: number
                  }
                  Update: {
                    "amount"?: number,"expense_id"?: string,"id"?: string,"label"?: string,"qty"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "expense_items_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    }
                  ]
                },"expense_payers": {
                  Row: {
                    "amount": number,"expense_id": string,"group_id": string,"member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"expense_id": string,"group_id": string,"member_id": string
                  }
                  Update: {
                    "amount"?: number,"expense_id"?: string,"group_id"?: string,"member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expense_payers_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expense_payers_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "expense_payers_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    }
                  ]
                },"expense_shares": {
                  Row: {
                    "amount": number,"expense_id": string,"group_id": string,"member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"expense_id": string,"group_id": string,"member_id": string
                  }
                  Update: {
                    "amount"?: number,"expense_id"?: string,"group_id"?: string,"member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expense_shares_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expense_shares_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "expense_shares_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "approval_status": Database["public"]['Enums']["approval_status"],"approved_at": string | null,"approved_by": string | null,"category": string | null,"created_at": string,"created_by": string,"deleted_at": string | null,"group_id": string,"id": string,"receipt_path": string | null,"spent_on": string,"split_mode": Database["public"]['Enums']["split_mode"],"title": string,"total": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_status"?: Database["public"]['Enums']["approval_status"],"approved_at"?: string | null,"approved_by"?: string | null,"category"?: string | null,"created_at"?: string,"created_by"?: string,"deleted_at"?: string | null,"group_id": string,"id"?: string,"receipt_path"?: string | null,"spent_on"?: string,"split_mode"?: Database["public"]['Enums']["split_mode"],"title": string,"total": number,"updated_at"?: string
                  }
                  Update: {
                    "approval_status"?: Database["public"]['Enums']["approval_status"],"approved_at"?: string | null,"approved_by"?: string | null,"category"?: string | null,"created_at"?: string,"created_by"?: string,"deleted_at"?: string | null,"group_id"?: string,"id"?: string,"receipt_path"?: string | null,"spent_on"?: string,"split_mode"?: Database["public"]['Enums']["split_mode"],"title"?: string,"total"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"group_members": {
                  Row: {
                    "created_at": string,"display_name": string,"group_id": string,"id": string,"left_at": string | null,"left_user_id": string | null,"role": Database["public"]['Enums']["member_role"],"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"group_id": string,"id"?: string,"left_at"?: string | null,"left_user_id"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"group_id"?: string,"id"?: string,"left_at"?: string | null,"left_user_id"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"group_removed_users": {
                  Row: {
                    "group_id": string,"removed_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "group_id": string,"removed_at"?: string,"user_id": string
                  }
                  Update: {
                    "group_id"?: string,"removed_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_removed_users_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"groups": {
                  Row: {
                    "approval_threshold": number | null,"created_at": string,"created_by": string,"id": string,"kind": Database["public"]['Enums']["group_kind"],"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_threshold"?: number | null,"created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["group_kind"],"name": string,"updated_at"?: string
                  }
                  Update: {
                    "approval_threshold"?: number | null,"created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["group_kind"],"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invites": {
                  Row: {
                    "created_at": string,"created_by": string,"expires_at": string,"group_id": string,"id": string,"member_id": string | null,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"expires_at"?: string,"group_id": string,"id"?: string,"member_id"?: string | null,"token"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"expires_at"?: string,"group_id"?: string,"id"?: string,"member_id"?: string | null,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invites_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invites_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "invites_group_id_member_id_fkey"
      columns: ["group_id","member_id"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"gcash_number": string | null,"maya_number": string | null,"qr_payload": string | null,"setup_dismissed_at": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"gcash_number"?: string | null,"maya_number"?: string | null,"qr_payload"?: string | null,"setup_dismissed_at"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"gcash_number"?: string | null,"maya_number"?: string | null,"qr_payload"?: string | null,"setup_dismissed_at"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reminders": {
                  Row: {
                    "created_at": string,"created_by": string,"creditor_member": string,"debtor_member": string,"every_days": number,"group_id": string,"id": string,"last_sent_at": string | null,"next_at": string,"paused": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"creditor_member": string,"debtor_member": string,"every_days": number,"group_id": string,"id"?: string,"last_sent_at"?: string | null,"next_at"?: string,"paused"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"creditor_member"?: string,"debtor_member"?: string,"every_days"?: number,"group_id"?: string,"id"?: string,"last_sent_at"?: string | null,"next_at"?: string,"paused"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminders_group_id_creditor_member_fkey"
      columns: ["group_id","creditor_member"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "reminders_group_id_creditor_member_fkey"
      columns: ["group_id","creditor_member"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    },{
      foreignKeyName: "reminders_group_id_debtor_member_fkey"
      columns: ["group_id","debtor_member"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "reminders_group_id_debtor_member_fkey"
      columns: ["group_id","debtor_member"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    },{
      foreignKeyName: "reminders_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"settlements": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string,"from_member": string,"group_id": string,"id": string,"method": Database["public"]['Enums']["settlement_method"],"proof_path": string | null,"self_confirmed": boolean,"status": Database["public"]['Enums']["settlement_status"],"to_member": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string,"from_member": string,"group_id": string,"id"?: string,"method": Database["public"]['Enums']["settlement_method"],"proof_path"?: string | null,"self_confirmed"?: boolean,"status"?: Database["public"]['Enums']["settlement_status"],"to_member": string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string,"from_member"?: string,"group_id"?: string,"id"?: string,"method"?: Database["public"]['Enums']["settlement_method"],"proof_path"?: string | null,"self_confirmed"?: boolean,"status"?: Database["public"]['Enums']["settlement_status"],"to_member"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "settlements_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "settlements_group_id_from_member_fkey"
      columns: ["group_id","from_member"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "settlements_group_id_from_member_fkey"
      columns: ["group_id","from_member"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    },{
      foreignKeyName: "settlements_group_id_to_member_fkey"
      columns: ["group_id","to_member"]
isOneToOne: false
      referencedRelation: "group_members"
      referencedColumns: ["group_id","id"]
    },{
      foreignKeyName: "settlements_group_id_to_member_fkey"
      columns: ["group_id","to_member"]
isOneToOne: false
      referencedRelation: "member_balances"
      referencedColumns: ["group_id","member_id"]
    }
                  ]
                }
          }
          Views: {
            "budget_usage": {
                  Row: {
                    "budget": number | null,"category": string | null,"group_id": string | null,"spent": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"member_balances": {
                  Row: {
                    "balance": number | null,"group_id": string,"member_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "group_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "accept_invite":
{ Args: { "p_token": string }; Returns: string
                           },
"can_act_for":
{ Args: { "p_member": string }; Returns: boolean
                           },
"can_edit_expense":
{ Args: { "p_expense": string }; Returns: boolean
                           },
"create_invite":
{ Args: { "p_group": string,"p_member"?: string }; Returns: string
                           },
"delete_group":
{ Args: { "p_check_only"?: boolean,"p_group": string }; Returns: undefined
                           },
"due_reminders":
{ Args: Record<PropertyKey, never>; Returns: {
              "amount": number,"creditor_name": string,"debtor_name": string,"every_days": number,"group_id": string,"group_name": string,"id": string,"user_id": string
            }[]
                           },
"forgive_debt":
{ Args: { "p_amount"?: number,"p_creditor": string,"p_debtor": string,"p_group": string }; Returns: number
                           },
"has_role":
{ Args: { "p_group": string,"p_roles": (string)[] }; Returns: boolean
                           },
"hook_before_user_created":
{ Args: { "event": Json }; Returns: Json
                           },
"invite_preview":
{ Args: { "p_token": string }; Returns: {
              "already_member": boolean,"group_id": string,"group_name": string,"inviter_name": string,"removed": boolean
            }[]
                           },
"invoke_send_reminders":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"is_member":
{ Args: { "p_group": string }; Returns: boolean
                           },
"is_receipt_path":
{ Args: { "p": string }; Returns: boolean
                           },
"leave_group":
{ Args: { "p_group": string }; Returns: undefined
                           },
"member_has_history":
{ Args: { "p_member": string }; Returns: boolean
                           },
"my_group_ids":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"remove_member":
{ Args: { "p_member": string }; Returns: undefined
                           },
"reset_invite_link":
{ Args: { "p_group": string }; Returns: undefined
                           },
"review_expense":
{ Args: { "p_approve": boolean,"p_expense": string }; Returns: Database["public"]['Enums']["approval_status"]
                           },
"save_expense":
{ Args: { "p": Json }; Returns: string
                           },
"set_approval_threshold":
{ Args: { "p_amount": number,"p_group": string }; Returns: undefined
                           },
"shares_group_with":
{ Args: { "p_user": string }; Returns: boolean
                           }
          }
          Enums: {
            "approval_status": "not_needed"|"pending"|"approved"|"rejected","group_kind": "barkada"|"org","member_role": "owner"|"treasurer"|"officer"|"member","settlement_method": "gcash"|"maya"|"cash"|"forgiven","settlement_status": "pending"|"confirmed"|"rejected","split_mode": "equal"|"item"|"share"|"exact"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "approval_status": ["not_needed", "pending", "approved", "rejected"],"group_kind": ["barkada", "org"],"member_role": ["owner", "treasurer", "officer", "member"],"settlement_method": ["gcash", "maya", "cash", "forgiven"],"settlement_status": ["pending", "confirmed", "rejected"],"split_mode": ["equal", "item", "share", "exact"]
          }
        }
} as const
