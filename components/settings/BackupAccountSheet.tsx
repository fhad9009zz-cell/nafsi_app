import { CheckCircle2, Download, KeyRound, ShieldAlert, ShieldCheck, Trash2, Upload } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { SettingsBottomSheet } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { requestOwnAccountDeletion } from '@/lib/auth';
import { syncUserProgressWithCloudAsync } from '@/lib/cloudSync';
import { exportEncryptedBackupAsync, exportLocalBackupAsync, importLocalBackupAsync } from '@/lib/localBackup';
import { verifyQuranDatabaseIntegrity } from '@/lib/quranDb';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

export function BackupAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const user = useAuthStore((s) => s.user);
  const appleAuthorizationCode = useAuthStore((s) => s.appleAuthorizationCode);
  const signOut = useAuthStore((s) => s.signOut);
  const leaveRoomPresence = usePresenceStore((s) => s.leaveRoomPresence);
  const [passphrase, setPassphrase] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleCloudSync = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const res = await syncUserProgressWithCloudAsync(user.id, true);
      setStatusMsg(res.statusTextAr);
    } finally { setBusy(false); }
  };

  const handleEncryptedExport = async () => {
    setBusy(true);
    try {
      const ok = await exportEncryptedBackupAsync(passphrase);
      setStatusMsg(ok ? 'تم تصدير النسخة المشفرة بـ AES-256 بنجاح ✓' : 'المشاركة غير متاحة على هذه المنصة.');
    } catch (e) { setStatusMsg(e instanceof Error ? e.message : 'تعذر تصدير النسخة المشفرة.'); } finally { setBusy(false); }
  };

  const handlePlainExport = async () => {
    setBusy(true);
    try {
      const ok = await exportLocalBackupAsync();
      setStatusMsg(ok ? 'تم تصدير ملف JSON بنجاح.' : 'المشاركة غير متاحة.');
    } catch { setStatusMsg('تعذر التصدير.'); } finally { setBusy(false); }
  };

  const handleImport = async () => {
    setBusy(true);
    try {
      const res = await importLocalBackupAsync(passphrase);
      if (res) setStatusMsg(`تمت استعادة بياناتك بنجاح ✓ (صفحة ${res.quran.lastPage} • تسبيح ${res.dhikr.totalTasbeehCount}).`);
    } catch (e) { setStatusMsg(e instanceof Error ? e.message : 'ملف غير صالح أو كلمة المرور خاطئة.'); } finally { setBusy(false); }
  };

  const handleVerifyDb = async () => {
    setBusy(true);
    try {
      const rep = await verifyQuranDatabaseIntegrity();
      setStatusMsg(rep.verified ? `سلامة المصحف مؤكدة ✓ (${rep.edition} • ${rep.surahCount} سورة • ${rep.ayahCount} آية)` : 'تعذر التحقق الكامل من عدد الآيات؛ أعد تشغيل التطبيق.');
    } catch { setStatusMsg('تعذر التحقق من المحتوى المحفوظ.'); } finally { setBusy(false); }
  };

  const confirmDelete = () => Alert.alert('حذف الحساب نهائياً', 'سيُحذف حسابك السحابي نهائياً وفق متطلبات المتاجر مع إبطال مفاتيح الدخول، وتبقى بيانات المصحف على جهازك.', [
    { text: 'إلغاء', style: 'cancel' },
    {
      text: 'تأكيد الحذف', style: 'destructive',
      onPress: () => void (async () => {
        setBusy(true);
        await leaveRoomPresence('حذف الحساب');
        const res = await requestOwnAccountDeletion(appleAuthorizationCode ?? undefined);
        if (res.deleted) { await signOut(); setStatusMsg('تم حذف الحساب السحابي وإلغاء الجلسة بأمان ✓'); } else setStatusMsg(res.error ?? 'تأكد من نشر دالة delete-own-account على Supabase.');
        setBusy(false);
      })(),
    },
  ]);

  return (
    <SettingsBottomSheet visible={visible} title="ميثاق السيادة والنسخ المشفر" onClose={onClose}>
      <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3.5 mb-3 gap-1">
        <View className="flex-row-reverse items-center gap-1.5">
          <ShieldCheck size={15} color={theme.sage} />
          <Text style={{ color: theme.sage }} className="text-xs font-black">ميثاق الأمانة والسيادة على البيانات</Text>
        </View>
        <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">
          عباداتك محفوظة محلياً ١٠٠٪ • معرّف الإعلانات: غير مطلوب (٠ إعلانات) • صلاحية الميكروفون: محظورة برمجياً.
        </Text>
      </View>

      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row-reverse items-center rounded-2xl border px-3 py-2 gap-2 mb-3">
        <KeyRound size={15} color={theme.gold} />
        <TextInput
          value={passphrase}
          onChangeText={setPassphrase}
          placeholder="كلمة مرور النسخة المشفرة (6 أحرف فأكثر)"
          placeholderTextColor={theme.textMuted}
          secureTextEntry
          style={{ color: theme.textPrimary }}
          className="flex-1 text-xs text-right"
        />
      </View>

      <View className="gap-2 mb-4">
        {user ? <Pressable disabled={busy} onPress={() => { void handleCloudSync(); }} style={{ backgroundColor: theme.gold }} className="rounded-2xl py-3 flex-row items-center justify-center gap-2"><CheckCircle2 size={16} color={theme.onGold} /><Text style={{ color: theme.onGold }} className="text-xs font-bold">مزامنة التقدم السحابي الآن</Text></Pressable> : null}
        <Pressable disabled={busy} onPress={() => { void handleEncryptedExport(); }} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 flex-row items-center justify-center gap-2"><Upload size={16} color={theme.onSage} /><Text style={{ color: theme.onSage }} className="text-xs font-bold">تصدير نسخة مشفرة محمية (AES-256)</Text></Pressable>
        <Pressable disabled={busy} onPress={() => { void handleImport(); }} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border py-3 flex-row items-center justify-center gap-2"><Download size={16} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-bold">استيراد نسخة (مشفرة أو JSON)</Text></Pressable>
        <Pressable disabled={busy} onPress={() => { void handlePlainExport(); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border py-2.5 items-center"><Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">تصدير سريع غير مشفر (JSON)</Text></Pressable>
        <Pressable disabled={busy} onPress={() => { void handleVerifyDb(); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border py-2.5 flex-row items-center justify-center gap-2"><CheckCircle2 size={15} color={theme.sage} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">فحص سلامة نص المصحف</Text></Pressable>
      </View>

      {user ? (
        <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border p-4 gap-2 mb-3">
          <View className="flex-row items-center gap-2"><ShieldAlert size={16} color={theme.coral} /><Text style={{ color: theme.coral }} className="text-xs font-black">حذف الحساب نهائياً</Text></View>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">يحذف بياناتك من الخادم فوراً ويبطل رمز الدخول حسب اشتراطات المتاجر.</Text>
          <Pressable disabled={busy} onPress={confirmDelete} style={{ backgroundColor: theme.coral }} className="rounded-xl py-2.5 flex-row items-center justify-center gap-2"><Trash2 size={14} color="#FFFFFF" /><Text className="text-white text-xs font-bold">حذف الحساب نهائياً</Text></Pressable>
        </View>
      ) : null}
      {statusMsg ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-right leading-5">{statusMsg}</Text> : null}
    </SettingsBottomSheet>
  );
}
