import { CheckCircle2, Download, ShieldAlert, Trash2, Upload } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { SettingsBottomSheet } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { requestOwnAccountDeletion } from '@/lib/auth';
import { exportLocalBackupAsync, importLocalBackupAsync } from '@/lib/localBackup';
import { verifyQuranDatabaseIntegrity } from '@/lib/quranDb';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

export function BackupAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const leaveRoomPresence = usePresenceStore((s) => s.leaveRoomPresence);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    setBusy(true);
    try {
      const ok = await exportLocalBackupAsync();
      setStatusMsg(ok ? 'تم إنشاء ومشاركة ملف النسخة الاحتياطية بنجاح.' : 'المشاركة غير متاحة على هذه المنصة.');
    } catch { setStatusMsg('تعذر تصدير النسخة الاحتياطية.'); } finally { setBusy(false); }
  };

  const handleImport = async () => {
    setBusy(true);
    try {
      const res = await importLocalBackupAsync();
      if (res) setStatusMsg(`تمت استعادة الإعدادات (صفحة ${res.quran.lastPage} • تسبيح ${res.dhikr.totalTasbeehCount}).`);
    } catch (e) { setStatusMsg(e instanceof Error ? e.message : 'ملف غير صالح.'); } finally { setBusy(false); }
  };

  const handleVerifyDb = async () => {
    setBusy(true);
    try {
      const rep = await verifyQuranDatabaseIntegrity();
      setStatusMsg(rep.verified ? `سلامة المصحف مؤكدة ✓ (${rep.edition} • ${rep.surahCount} سورة • ${rep.ayahCount} آية)` : 'تعذر التحقق الكامل من عدد الآيات؛ أعد تشغيل التطبيق.');
    } catch { setStatusMsg('تعذر فحص قاعدة بيانات SQLite.'); } finally { setBusy(false); }
  };

  const confirmDelete = () => Alert.alert('حذف الحساب نهائياً', 'سيُحذف حسابك السحابي نهائياً وفق متطلبات المتاجر، مع بقاء المصحف أوفلاين.', [
    { text: 'إلغاء', style: 'cancel' },
    {
      text: 'تأكيد الحذف', style: 'destructive',
      onPress: () => void (async () => {
        setBusy(true);
        await leaveRoomPresence('حذف الحساب');
        const res = await requestOwnAccountDeletion();
        if (res.deleted) { await signOut(); setStatusMsg('تم حذف الحساب السحابي بأمان.'); } else setStatusMsg(res.error ?? 'تأكد من نشر دالة delete-own-account على Supabase.');
        setBusy(false);
      })(),
    },
  ]);

  return (
    <SettingsBottomSheet visible={visible} title="الحساب والنسخ الاحتياطي المحلي ($0)" onClose={onClose}>
      <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5 mb-3">احفظ تقدمك (آخر صفحة، العلامات، التسبيح، والسنن) في ملف JSON محلي تنقله لأي هاتف مجاناً.</Text>
      <View className="gap-2.5 mb-4">
        <Pressable disabled={busy} onPress={() => { void handleExport(); }} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 flex-row items-center justify-center gap-2"><Upload size={16} color={theme.onSage} /><Text style={{ color: theme.onSage }} className="text-xs font-bold">تصدير نسخة احتياطية (.json)</Text></Pressable>
        <Pressable disabled={busy} onPress={() => { void handleImport(); }} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border py-3 flex-row items-center justify-center gap-2"><Download size={16} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-bold">استيراد نسخة احتياطية</Text></Pressable>
        <Pressable disabled={busy} onPress={() => { void handleVerifyDb(); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border py-3 flex-row items-center justify-center gap-2"><CheckCircle2 size={16} color={theme.sage} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">فحص سلامة قاعدة بيانات المصحف SQLite</Text></Pressable>
      </View>
      {user ? (
        <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border p-4 gap-2 mb-3">
          <View className="flex-row items-center gap-2"><ShieldAlert size={16} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-xs font-black">حذف الحساب نهائياً (متطلب Huawei AppGallery)</Text></View>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">تسجيل الخروج لا يغني عن حذف الحساب؛ هذا الزر يحذف بياناتك من الخادم فوراً عبر Edge Function.</Text>
          <Pressable disabled={busy} onPress={confirmDelete} style={{ backgroundColor: theme.coral }} className="rounded-xl py-2.5 flex-row items-center justify-center gap-2"><Trash2 size={14} color="#FFFFFF" /><Text className="text-white text-xs font-bold">حذف الحساب نهائياً</Text></Pressable>
        </View>
      ) : null}
      {statusMsg ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-right leading-5">{statusMsg}</Text> : null}
    </SettingsBottomSheet>
  );
}
