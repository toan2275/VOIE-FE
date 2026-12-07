import { EntityLabel } from '../enums/EntityLabel';
import { ExtractionMethod } from '../enums/ExtractionMethod';
import { FieldStatus } from '../enums/FieldStatus';
import { OrderStatus } from '../enums/OrderStatus';

export const EXTRACTION_METHOD_META: Record<ExtractionMethod, { label: string; shortLabel: string; badge: string; desc: string }> = {
  M3_hybrid_ner_norm: {
    label: 'M3 — Hybrid NER + Fuzzy Catalog (Khuyên dùng)',
    shortLabel: 'M3 Hybrid',
    badge: 'badge-active',
    desc: 'Averaged Perceptron BIO-Viterbi + hậu xử lý ngữ cảnh + Damerau-Levenshtein ≤ 1'
  },
  M2_ner_perceptron: {
    label: 'M2 — Perceptron BIO-Viterbi NER',
    shortLabel: 'M2 Perceptron',
    badge: 'badge-confirmed',
    desc: 'Mô hình chuỗi Averaged Structured Perceptron gắn nhãn 19 thẻ BIO'
  },
  M1_baseline_regex: {
    label: 'M1 — Baseline Regex + Exact Match',
    shortLabel: 'M1 Regex',
    badge: 'badge-draft',
    desc: 'Luật biểu thức chính quy kết hợp tra khớp chính xác từ điển (fuzzy = false)'
  }
};

export const FIELD_DISPLAY_ORDER: EntityLabel[] = [
  'ITEM',
  'ATTR_COLOR',
  'ATTR_SIZE',
  'QTY',
  'NAME',
  'PHONE',
  'ADDR',
  'TIME',
  'PRICE_NOTE'
];

export const ENTITY_LABEL_META: Record<EntityLabel, { label: string; color: string; bg: string; border: string }> = {
  ITEM: { label: 'Mặt hàng / SKU', color: '#065f46', bg: '#d1fae5', border: '#10b981' },
  ATTR_COLOR: { label: 'Màu sắc', color: '#9a3412', bg: '#ffedd5', border: '#f97316' },
  ATTR_SIZE: { label: 'Kích cỡ', color: '#1e40af', bg: '#dbeafe', border: '#3b82f6' },
  QTY: { label: 'Số lượng', color: '#5b21b6', bg: '#ede9fe', border: '#8b5cf6' },
  NAME: { label: 'Người nhận', color: '#9d174d', bg: '#fce7f3', border: '#ec4899' },
  PHONE: { label: 'Số điện thoại', color: '#0f766e', bg: '#ccfbf1', border: '#14b8a6' },
  ADDR: { label: 'Địa chỉ giao', color: '#854d0e', bg: '#fef9c3', border: '#eab308' },
  TIME: { label: 'Thời gian giao', color: '#3730a3', bg: '#e0e7ff', border: '#6366f1' },
  PRICE_NOTE: { label: 'Giá tham khảo', color: '#334155', bg: '#f1f5f9', border: '#64748b' }
};

export const FIELD_STATUS_META: Record<FieldStatus, { label: string; badgeClass: string }> = {
  FOUND: { label: 'Đủ căn cứ', badgeClass: 'badge-active' },
  MISSING: { label: 'Thiếu', badgeClass: 'badge-pending' },
  AMBIGUOUS: { label: 'Mơ hồ / Xung đột', badgeClass: 'badge-quarantine' },
  OUT_OF_CATALOG: { label: 'Ngoài danh mục', badgeClass: 'badge-inactive' }
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  PENDING_REVIEW: { label: 'Chờ duyệt', badgeClass: 'badge-pending' },
  CONFIRMED: { label: 'Đã xác nhận', badgeClass: 'badge-active' },
  REJECTED: { label: 'Đã từ chối', badgeClass: 'badge-inactive' }
};

export const TURN_INTENT_META: Record<string, { label: string; badgeClass: string }> = {
  ORDER_INFO: { label: 'Thông tin đơn', badgeClass: 'badge-confirmed' },
  CHANGE_MIND: { label: 'Khách đổi ý', badgeClass: 'badge-quarantine' },
  ADD_ITEM: { label: 'Mua thêm món', badgeClass: 'badge-active' }
};
