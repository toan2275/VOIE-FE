export type ActionType = 'CREATE' | 'READ' | 'WRITE' | 'UPDATE' | 'DELETE' | 'EXPORT';

export interface CheckPermissionRequest {
  resource: string;
  action: ActionType;
}
