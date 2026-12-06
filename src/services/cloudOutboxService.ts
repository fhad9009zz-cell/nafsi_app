import AsyncStorage from '@react-native-async-storage/async-storage';

export interface OutboxTask {
  id: string;
  endpoint: string;
  method: 'POST' | 'PATCH';
  headers: Record<string, string>;
  body: string;
  createdAt: string;
  attempts: number;
}

const OUTBOX_STORAGE_KEY = '@nafsi/cloud_outbox_v1';
const MAX_OUTBOX_ITEMS = 50;

export async function loadOutboxTasks(): Promise<OutboxTask[]> {
  try {
    const raw = await AsyncStorage.getItem(OUTBOX_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is OutboxTask =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as OutboxTask).id === 'string' &&
        typeof (item as OutboxTask).endpoint === 'string' &&
        typeof (item as OutboxTask).body === 'string'
    );
  } catch {
    return [];
  }
}

async function saveOutboxTasks(tasks: OutboxTask[]): Promise<void> {
  try {
    await AsyncStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(tasks.slice(-MAX_OUTBOX_ITEMS)));
  } catch {
    // تجاهل صامت عند تعذر التخزين المحلي
  }
}

export async function enqueueOutboxTask(
  task: Omit<OutboxTask, 'id' | 'createdAt' | 'attempts'>
): Promise<OutboxTask[]> {
  const current = await loadOutboxTasks();
  const nextTask: OutboxTask = {
    ...task,
    id: `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    attempts: 0,
  };
  const updated = [...current, nextTask];
  await saveOutboxTasks(updated);
  return updated;
}

export async function flushOutboxTasks(): Promise<{
  flushedCount: number;
  remainingCount: number;
}> {
  const current = await loadOutboxTasks();
  if (current.length === 0) {
    return { flushedCount: 0, remainingCount: 0 };
  }

  let flushedCount = 0;
  const remaining: OutboxTask[] = [];

  for (const task of current) {
    try {
      const response = await fetch(task.endpoint, {
        method: task.method,
        headers: task.headers,
        body: task.body,
      });
      if (response.ok) {
        flushedCount += 1;
      } else {
        remaining.push({ ...task, attempts: task.attempts + 1 });
      }
    } catch {
      remaining.push({ ...task, attempts: task.attempts + 1 });
    }
  }

  await saveOutboxTasks(remaining);
  return {
    flushedCount,
    remainingCount: remaining.length,
  };
}
