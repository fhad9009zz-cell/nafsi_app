export async function safeExecute<T>(fn: () => Promise<T> | T, fallbackValue: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallbackValue;
  }
}

export function hasChatMutePermission(roleOrEmail?: string | null): boolean {
  const val = String(roleOrEmail ?? "").trim().toLowerCase();
  return (
    val === "owner" ||
    val === "moderator" ||
    val === "nafsicloud1@gmail.com" ||
    val === "nafsicloud2@gmail.com"
  );
}

export function installNafsiStabilityGuards(): void {
  try {
    const g = globalThis as unknown as {
      ErrorUtils?: {
        getGlobalHandler?: () => ((err: unknown, isFatal?: boolean) => void) | undefined;
        setGlobalHandler?: (fn: (err: unknown, isFatal?: boolean) => void) => void;
      };
    };
    const prevHandler = g.ErrorUtils?.getGlobalHandler?.();
    g.ErrorUtils?.setGlobalHandler?.((error: unknown, isFatal?: boolean) => {
      if (isFatal) {
        // إبقاء التطبيق مستقراً دون إغلاق مفاجئ عند أخطاء الواجهة غير الحرجة
        void error;
      }
      prevHandler?.(error, false);
    });
  } catch {
    // تجاهل آمن إذا لم تكن ErrorUtils متاحة
  }
}
