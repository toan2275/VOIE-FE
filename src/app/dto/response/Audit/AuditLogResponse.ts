export interface AuditLogResponse {
  id: string;
  actor_username: string;
  module_name: string;
  action_name: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  before_json?: string | null;
  after_json?: string | null;
  created_at: string;
}
