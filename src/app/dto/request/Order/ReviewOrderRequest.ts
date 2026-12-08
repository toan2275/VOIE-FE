import { OrderStatus } from '../../../helper/enums/OrderStatus';

export interface ReviewOrderRequest {
  status: OrderStatus;
  note?: string;
}
