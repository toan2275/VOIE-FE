import { PostPlatform } from '../../../helper/enums/PostPlatform';

export interface ChannelConfigResponse {
  id: string;
  platform: PostPlatform;
  page_id: string;
  page_name: string;
  access_token: string | null;
  has_access_token: boolean;
  verify_token: string | null;
  webhook_enabled: boolean;
  status: string;
  last_sync_at: string | null;
}

export interface ChannelSyncResponse {
  channel_id: string;
  page_id: string;
  page_name: string;
  synced_posts: number;
  synced_comments: number;
  skipped_comments: number;
  synced_at: string;
  message: string;
}
