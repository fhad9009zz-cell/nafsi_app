import AsyncStorage from '@react-native-async-storage/async-storage';
import { KnowledgeItem } from '../components/DualKnowledgeCard';

const FAVORITES_STORAGE_KEY = '@nafsi/favorites_v1';

function isValidKnowledgeItem(candidate: unknown): candidate is KnowledgeItem {
  if (typeof candidate !== 'object' || candidate === null) {
    return false;
  }
  const record = candidate as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.title === 'string' &&
    typeof record.category === 'string' &&
    typeof record.simpleSummary === 'string' &&
    typeof record.detailedExplanation === 'string' &&
    typeof record.sourceAndGrading === 'string' &&
    typeof record.practicalApplication === 'string'
  );
}

async function persistFavorites(items: KnowledgeItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // تجاهل صامت عند تعذر الكتابة في التخزين المحلي
  }
}

export async function loadFavorites(): Promise<KnowledgeItem[]> {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidKnowledgeItem);
  } catch {
    return [];
  }
}

export async function toggleFavoriteItem(
  item: KnowledgeItem
): Promise<{ items: KnowledgeItem[]; isFavorite: boolean }> {
  const current = await loadFavorites();
  const exists = current.some((entry) => entry.id === item.id);

  const nextItems = exists
    ? current.filter((entry) => entry.id !== item.id)
    : [item, ...current];

  await persistFavorites(nextItems);
  return {
    items: nextItems,
    isFavorite: !exists,
  };
}

export async function removeFavoriteItem(id: string): Promise<KnowledgeItem[]> {
  const current = await loadFavorites();
  const nextItems = current.filter((entry) => entry.id !== id);
  await persistFavorites(nextItems);
  return nextItems;
}
