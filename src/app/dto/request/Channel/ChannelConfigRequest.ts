import { PostPlatform } from '../../../helper/enums/PostPlatform';

export interface UpsertChannelConfigRequest {
  platform: PostPlatform;
  page_id: string;
  page_name: string;
  access_token?: string;
  verify_token?: string;
  webhook_enabled?: boolean;
}
