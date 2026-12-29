import { EvidenceSpanRequest } from '../dto/request/Order/DraftOrderRequest';
import { MultiTurnExtractResponse } from '../dto/response/Extraction/ExtractionResponse';
import { CommentIntent } from './enums/CommentIntent';
import { CommentReplyStatus } from './enums/CommentReplyStatus';
import { ConversationStatus } from './enums/ConversationStatus';
import { EntityLabel } from './enums/EntityLabel';
import { FieldStatus } from './enums/FieldStatus';
import { OrderStatus } from './enums/OrderStatus';
import { PostPlatform } from './enums/PostPlatform';
import { PostStatus } from './enums/PostStatus';

const VALID_EVIDENCE_LABELS = new Set<string>([
  'ITEM',
  'ATTR_COLOR',
  'ATTR_SIZE',
  'QTY',
  'NAME',
  'PHONE',
  'ADDR',
  'TIME',
  'PRICE_NOTE'
]);

const MAX_EVIDENCE_SPAN_LENGTH = 500;

export function buildSafeEvidenceSpans(
  extraction: MultiTurnExtractResponse | null | undefined,
  rawMessage: string
): EvidenceSpanRequest[] {
  if (!extraction?.turns?.length || !rawMessage) {
    return [];
  }
  const collected: EvidenceSpanRequest[] = [];
  let searchCursor = 0;

  for (const turn of extraction.turns) {
    for (const span of turn.spans || []) {
      if (!VALID_EVIDENCE_LABELS.has(span.label) || !span.text || span.text.length > MAX_EVIDENCE_SPAN_LENGTH) {
        continue;
      }
      const idx = rawMessage.indexOf(span.text, searchCursor);
      const fallbackIdx = idx >= 0 ? idx : rawMessage.indexOf(span.text);
      if (fallbackIdx >= 0 && fallbackIdx + span.text.length <= rawMessage.length) {
        collected.push({
          label: span.label as EntityLabel,
          start_offset: fallbackIdx,
          end_offset: fallbackIdx + span.text.length,
          span_text: span.text,
          confidence: span.confidence ?? 0.9
        });
        if (idx >= 0) {
          searchCursor = idx + span.text.length;
        }
      }
    }
  }
  return collected;
}

export function getFieldStatusBadgeClass(status?: FieldStatus | null): string {
  switch (status) {
    case 'FOUND':
      return 'badge-success';
    case 'AMBIGUOUS':
      return 'badge-warning';
    case 'OUT_OF_CATALOG':
      return 'badge-danger';
    default:
      return 'badge-draft';
  }
}

export function getFieldStatusLabel(status?: FieldStatus | null): string {
  switch (status) {
    case 'FOUND':
      return 'Đã tìm thấy';
    case 'AMBIGUOUS':
      return 'Mơ hồ';
    case 'OUT_OF_CATALOG':
      return 'Ngoài danh mục';
    default:
      return 'Còn thiếu';
  }
}

export function getConversationStatusBadgeClass(status?: ConversationStatus | null): string {
  switch (status) {
    case 'OPEN':
      return 'badge-warning';
    case 'IN_PROGRESS':
      return 'badge-info';
    case 'CONVERTED_TO_ORDER':
      return 'badge-indigo';
    case 'CLOSED':
      return 'badge-draft';
    default:
      return 'badge-draft';
  }
}

export function getConversationStatusLabel(status?: ConversationStatus | null): string {
  switch (status) {
    case 'OPEN':
      return 'Chờ phản hồi';
    case 'IN_PROGRESS':
      return 'Đang tư vấn';
    case 'CONVERTED_TO_ORDER':
      return 'Chờ duyệt đơn';
    case 'CLOSED':
      return 'Đã đóng';
    default:
      return 'Mở';
  }
}

export function getLinkedOrderBadgeClass(orderStatus?: OrderStatus | null): string {
  switch (orderStatus) {
    case 'CONFIRMED':
      return 'badge-success';
    case 'RETURN_REQUESTED':
      return 'badge-warning';
    case 'RETURNED':
    case 'REJECTED':
      return 'badge-danger';
    case 'CANCELLED':
      return 'badge-draft';
    case 'PENDING_REVIEW':
      return 'badge-warning';
    default:
      return 'badge-indigo';
  }
}

export function getLinkedOrderLabel(orderStatus?: OrderStatus | null): string {
  switch (orderStatus) {
    case 'CONFIRMED':
      return 'Đã chốt đơn';
    case 'RETURN_REQUESTED':
      return 'Yêu cầu trả/đổi';
    case 'RETURNED':
      return 'Đã trả hàng';
    case 'REJECTED':
      return 'Đã từ chối';
    case 'CANCELLED':
      return 'Đã hủy';
    case 'PENDING_REVIEW':
      return 'Chờ duyệt';
    default:
      return 'Đã lên đơn';
  }
}

export function getLinkedOrderAlertClass(orderStatus?: OrderStatus | null): string {
  switch (orderStatus) {
    case 'CONFIRMED':
      return 'voie-alert--success';
    case 'RETURNED':
    case 'REJECTED':
      return 'voie-alert--error';
    case 'PENDING_REVIEW':
    case 'RETURN_REQUESTED':
    case 'CANCELLED':
      return 'voie-alert--warning';
    default:
      return 'voie-alert--info';
  }
}

export function getPlatformLabel(platform: PostPlatform): string {
  switch (platform) {
    case 'FACEBOOK':
      return 'Facebook';
    case 'MULTI_CHANNEL':
      return 'Đa kênh';
    default:
      return 'Cửa hàng';
  }
}

export function getPostStatusLabel(status: PostStatus): string {
  switch (status) {
    case 'PUBLISHED':
      return 'Đang đăng';
    case 'DRAFT':
      return 'Bản nháp';
    default:
      return 'Lưu trữ';
  }
}

export function getPostStatusBadgeClass(status: PostStatus): string {
  switch (status) {
    case 'PUBLISHED':
      return 'badge-success';
    case 'DRAFT':
      return 'badge-warning';
    default:
      return 'badge-draft';
  }
}

export function getCommentIntentLabel(intent: CommentIntent): string {
  switch (intent) {
    case 'ORDER_INTENT':
      return 'Có nhu cầu mua';
    case 'PRODUCT_INQUIRY':
      return 'Hỏi sản phẩm';
    case 'CANCEL_INTENT':
      return 'Muốn hủy đơn';
    case 'RETURN_INTENT':
      return 'Yêu cầu trả hàng';
    case 'EXCHANGE_INTENT':
      return 'Đổi sang mẫu khác';
    case 'OUT_OF_CATALOG':
      return 'Ngoài Catalog';
    default:
      return 'Tương tác chung';
  }
}

export function getCommentIntentBadgeClass(intent: CommentIntent): string {
  switch (intent) {
    case 'ORDER_INTENT':
      return 'badge-indigo';
    case 'PRODUCT_INQUIRY':
      return 'badge-info';
    case 'CANCEL_INTENT':
    case 'EXCHANGE_INTENT':
      return 'badge-warning';
    case 'RETURN_INTENT':
    case 'OUT_OF_CATALOG':
      return 'badge-danger';
    default:
      return 'badge-draft';
  }
}

export function getReplyStatusLabel(status: CommentReplyStatus): string {
  switch (status) {
    case 'DRAFT_GENERATED':
      return 'Đã lên đơn nháp';
    case 'REPLIED':
      return 'Đã trả lời';
    case 'PENDING':
      return 'Chờ xử lý';
    case 'FAILED':
      return 'Gửi lỗi';
    default:
      return 'Bỏ qua';
  }
}

export function getReplyStatusBadgeClass(status: CommentReplyStatus): string {
  switch (status) {
    case 'REPLIED':
      return 'badge-success';
    case 'DRAFT_GENERATED':
      return 'badge-indigo';
    case 'PENDING':
      return 'badge-warning';
    case 'FAILED':
      return 'badge-danger';
    default:
      return 'badge-draft';
  }
}
