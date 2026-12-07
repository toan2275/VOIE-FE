import { PostPlatform } from '../../../helper/enums/PostPlatform';

export interface ChannelConfigResponse {
  id: string;
  platform: PostPlatform;
  page_id: string;
  page_name: string;
  webhook_enabled: boolean;
  status: string;
  last_sync_at: string | null;
}
