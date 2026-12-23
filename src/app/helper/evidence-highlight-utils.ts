export interface HighlightableSpan {
  start: number;
  end: number;
  label: string;
  text?: string;
  normalized_value?: unknown;
  status?: string;
  confidence?: number | null;
}

export interface HighlightedTextSegment {
  text: string;
  isSpan: boolean;
  label?: string;
  labelVi?: string;
  colorClass?: string;
  tooltip?: string;
  status?: string;
}

export interface EntityLabelMeta {
  label: string;
  shortVi: string;
  fullVi: string;
  colorClass: string;
}

const ENTITY_LABEL_META_MAP: Record<string, EntityLabelMeta> = {
  ITEM: { label: 'ITEM', shortVi: 'SP', fullVi: 'Sản phẩm', colorClass: 'hl-span--item' },
  ATTR_COLOR: { label: 'ATTR_COLOR', shortVi: 'Màu', fullVi: 'Màu sắc', colorClass: 'hl-span--color' },
  ATTR_SIZE: { label: 'ATTR_SIZE', shortVi: 'Size', fullVi: 'Kích cỡ', colorClass: 'hl-span--size' },
  QTY: { label: 'QTY', shortVi: 'SL', fullVi: 'Số lượng', colorClass: 'hl-span--qty' },
  NAME: { label: 'NAME', shortVi: 'Tên', fullVi: 'Người nhận', colorClass: 'hl-span--name' },
  PHONE: { label: 'PHONE', shortVi: 'SĐT', fullVi: 'Số điện thoại', colorClass: 'hl-span--phone' },
  ADDR: { label: 'ADDR', shortVi: 'Đ/C', fullVi: 'Địa chỉ', colorClass: 'hl-span--addr' },
  TIME: { label: 'TIME', shortVi: 'Giờ', fullVi: 'Thời gian giao', colorClass: 'hl-span--time' },
  PRICE_NOTE: { label: 'PRICE_NOTE', shortVi: 'Giá', fullVi: 'Ghi chú giá', colorClass: 'hl-span--price' }
};

export const EVIDENCE_LEGEND_ITEMS: EntityLabelMeta[] = Object.values(ENTITY_LABEL_META_MAP);

export function getEntityLabelMeta(label?: string | null): EntityLabelMeta {
  const key = (label || '').trim().toUpperCase();
  return (
    ENTITY_LABEL_META_MAP[key] || {
      label: key || 'ENTITY',
      shortVi: key || 'Nhãn',
      fullVi: key || 'Thực thể',
      colorClass: 'hl-span--default'
    }
  );
}

export function buildHighlightedSegments(
  sourceText: string | null | undefined,
  spans: HighlightableSpan[] | null | undefined
): HighlightedTextSegment[] {
  const text = sourceText || '';
  if (!text) {
    return [];
  }
  if (!spans || spans.length === 0) {
    return [{ text, isSpan: false }];
  }

  const normalizedSpans = spans
    .filter(
      (s) =>
        Number.isFinite(s.start) &&
        Number.isFinite(s.end) &&
        s.start >= 0 &&
        s.end > s.start &&
        s.end <= text.length
    )
    .sort((a, b) => a.start - b.start || b.end - a.end);

  if (normalizedSpans.length === 0) {
    return [{ text, isSpan: false }];
  }

  const segments: HighlightedTextSegment[] = [];
  let cursor = 0;

  for (const span of normalizedSpans) {
    if (span.start < cursor) {
      continue;
    }
    if (span.start > cursor) {
      segments.push({ text: text.slice(cursor, span.start), isSpan: false });
    }

    const meta = getEntityLabelMeta(span.label);
    const sliceText = text.slice(span.start, span.end);
    segments.push({
      text: sliceText,
      isSpan: true,
      label: meta.label,
      labelVi: meta.shortVi,
      colorClass: meta.colorClass,
      status: span.status,
      tooltip: formatSpanTooltip(meta, span)
    });
    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isSpan: false });
  }

  return segments;
}

function formatSpanTooltip(meta: EntityLabelMeta, span: HighlightableSpan): string {
  const parts: string[] = [`${meta.fullVi} (${meta.label})`];
  if (span.normalized_value !== undefined && span.normalized_value !== null && `${span.normalized_value}`.trim()) {
    parts.push(`Chuẩn hóa: ${span.normalized_value}`);
  }
  if (span.status) {
    parts.push(`Trạng thái: ${span.status}`);
  }
  if (span.confidence !== undefined && span.confidence !== null) {
    parts.push(`Độ tin cậy: ${Math.round(span.confidence * 100)}%`);
  }
  return parts.join(' • ');
}
