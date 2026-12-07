import type { CardCategory } from '../../core/models/gift-card';

export const CATEGORIES: Record<CardCategory, { label: string; emoji: string }> = {
  none: { label: 'ללא', emoji: '💳' },
  food: { label: 'מזון', emoji: '🍔' },
  clothing: { label: 'ביגוד', emoji: '👕' },
  entertainment: { label: 'בידור', emoji: '🎬' },
  home: { label: 'בית', emoji: '🏠' },
  other: { label: 'אחר', emoji: '🎁' },
};
