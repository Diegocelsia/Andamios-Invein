export type Metric = {
  label: string;
  value: string;
  change: string;
  tone: 'accent' | 'warning' | 'danger';
};

export type ModuleCard = {
  title: string;
  description: string;
  primaryAction: string;
  secondaryAction: string;
  items: string[];
};

export type AppView =
  | 'dashboard'
  | 'inventory'
  | 'kits'
  | 'contracts'
  | 'maintenance'
  | 'finance'
  | 'crm'
  | 'security';

export type TimelineItem = {
  time: string;
  title: string;
  detail: string;
  state: 'ok' | 'warning' | 'danger';
};

export type DashboardApiModuleCard = {
  title: string;
  description: string;
  primary_action: string;
  secondary_action: string;
  items: string[];
};

export type DashboardResponse = {
  metrics: Metric[];
  modules: DashboardApiModuleCard[];
  timeline: TimelineItem[];
};

export type InventoryItemRecord = {
  sku: string;
  serial: string;
  category: 'vertical' | 'horizontal' | 'platform' | 'accessory';
  description: string;
  status: 'available' | 'reserved' | 'onsite' | 'inspection' | 'maintenance' | 'retired';
  location: 'warehouse' | 'jobsite' | 'transit';
  current_jobsite: string | null;
  last_inspection_at: string | null;
  source: 'baseline' | 'manual';
};

export type InventoryItemUpdatePayload = {
  status: InventoryItemRecord['status'];
  location: InventoryItemRecord['location'];
  current_jobsite: string | null;
  last_inspection_at: string | null;
};

export type InventoryComponentSummaryRecord = {
  sku: string;
  description: string;
  category: InventoryItemRecord['category'] | 'diagonal';
  baseline_target_items: number;
  baseline_items: number;
  manual_items: number;
  total_items: number;
  available_items: number;
  reserved_items: number;
  onsite_items: number;
  inspection_items: number;
  maintenance_items: number;
  retired_items: number;
};

export type KitComponentRecord = {
  sku: string;
  description: string;
  quantity: number;
};

export type KitRecord = {
  code: string;
  name: string;
  span_meters: string;
  level_count: number;
  components: KitComponentRecord[];
  available_to_commit: boolean;
};

export type KitReservationResponse = {
  code: string;
  reserved_serials: string[];
  reserved_count: number;
  message: string;
  contract_number: string | null;
};

export type ContractCreatePayload = {
  contract_number: string;
  customer_name: string;
  jobsite_name: string;
  billing_model: string;
  start_date: string;
  end_date: string;
  status: 'draft' | 'active' | 'closed';
  monthly_value: number;
  deposit_value: number;
};

export type ContractRecord = {
  contract_number: string;
  customer_name: string;
  jobsite_name: string;
  billing_model: string;
  start_date: string;
  end_date: string;
  status: 'draft' | 'active' | 'closed';
  monthly_value: number;
  deposit_value: number;
};

export type ContractUpdatePayload = {
  status: ContractRecord['status'];
};

export type MaintenanceRecord = {
  work_order: string;
  serial: string;
  finding: string;
  action_taken: string;
  cost_charged_to_customer: number;
  returned_at: string;
  next_due_review: string;
  item_status: InventoryItemRecord['status'];
  releasable: boolean;
};

export type AuditEventRecord = {
  happened_at: string;
  actor: string;
  action: string;
  module: string;
  entity_reference: string;
};

export type RoleRecord = {
  code: string;
  name: string;
  module_permissions: Record<string, string[]>;
};

export type AuthenticatedUser = {
  username: string;
  full_name: string;
  role_code: string;
  permissions: Record<string, string[]>;
};

export type LoginResponse = {
  access_token: string;
  token_type: string;
};