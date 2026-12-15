import { CheckCircle2, Download, KeyRound, ShieldCheck, Upload } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { NafsiConfirmModal } from '@/components/ui/NafsiConfirmModal';
import { SettingsBottomSheet } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { exportEncryptedBackupAsync, exportLocalBackupAsync, importLocalBackupAsync, resetAllLocalUserDataAsync } from '@/lib/localBackup';
import { verifyQuranDatabaseIntegrity } from '@/lib/quranDb';

export function BackupAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const [passphrase, setPassphrase] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [sheetSuspended, setSheetSuspended] = useState(false);
  const mountedRef = useRef(true);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
      setResetConfirmOpen(false);
      setSheetSuspended(false);
    }
  }, [visible]);

  const scheduleTransition = (delayMs: number, fn: () => void) => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
    if (delayMs <= 0) {
      fn();
      return;
    }
    transitionTimerRef.current = setTimeout(() => {
      transitionTimerRef.current = null;
      if (mountedRef.current) fn();
    }, delayMs);
  };

  const run = async (fn: () => Promise<void>, suspendNativeSheet = false) => {
    setBusy(true);
    const shouldSuspend = suspendNativeSheet && Platform.OS === 'ios';
    try {
      if (shouldSuspend) {
        setSheetSuspended(true);
        await new Promise<void>((resolve) => setTimeout(resolve, 360));
      }
      await fn();
    } catch (e) {
      if (mountedRef.current) setStatusMsg(e instanceof Error ? e.message : 'تعذر تنفيذ العملية.');
    } finally {
      if (shouldSuspend) {
        await new Promise<void>((resolve) => setTimeout(resolve, 180));
        if (mountedRef.current) setSheetSuspended(false);
      }
      if (mountedRef.current) setBusy(false);
    }
  };

  const handleOpenResetConfirm = () => {
    setSheetSuspended(true);
    scheduleTransition(Platform.OS === 'ios' ? 350 : 20, () => {
      setResetConfirmOpen(true);
    });
  };

  const handleCancelResetConfirm = () => {
    setResetConfirmOpen(false);
    scheduleTransition(Platform.OS === 'ios' ? 350 : 20, () => {
      setSheetSuspended(false);
    });
  };

  const handleConfirmReset = () => {
    setResetConfirmOpen(false);
    scheduleTransition(Platform.OS === 'ios' ? 350 : 20, () => {
      setSheetSuspended(false);
      void run(async () => {
        await resetAllLocalUserDataAsync();
        setStatusMsg('تم تصفير كل البيانات والبدء كجهاز جديد بنجاح ✓');
      });
    });
  };

  return (
    <>
      <SettingsBottomSheet visible={visible && !sheetSuspended && !resetConfirmOpen} title="النسخ الاحتياطي ونقل البيانات" onClose={onClose}>
        <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border p-3.5 mb-3 gap-1">
          <View className="flex-row-reverse items-center gap-1.5"><ShieldCheck size={15} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-black">ميثاق الأمانة والسيادة على البيانات</Text></View>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">عباداتك محفوظة محلياً ١٠٠٪ بدون حسابات أو خوادم • ٠ إعلانات • صلاحية الميكروفون محظورة برمجياً.</Text>
        </View>
        <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row-reverse items-center rounded-2xl border px-3 py-2 gap-2 mb-3">
          <KeyRound size={15} color={theme.gold} />
          <TextInput value={passphrase} onChangeText={setPassphrase} placeholder="كلمة مرور النسخة المشفرة (6 أحرف فأكثر)" placeholderTextColor={theme.textMuted} secureTextEntry style={{ color: theme.textPrimary }} className="flex-1 text-xs text-right" />
        </View>
        <View className="gap-2 mb-3">
          <Pressable disabled={busy} onPress={() => void run(async () => { setStatusMsg((await exportEncryptedBackupAsync(passphrase)) ? 'تم تصدير النسخة الاحتياطية المشفّرة بنجاح ✓' : 'المشاركة غير متاحة على هذه المنصة.'); }, true)} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 flex-row items-center justify-center gap-2"><Upload size={16} color={theme.onSage} /><Text style={{ color: theme.onSage }} className="text-xs font-bold">تصدير نسخة احتياطية مشفّرة برقم سري</Text></Pressable>
          <Pressable disabled={busy} onPress={() => void run(async () => { const res = await importLocalBackupAsync(passphrase); if (res) setStatusMsg(`تمت استعادة بياناتك بنجاح ✓ (صفحة ${res.quran.lastPage} • تسبيح ${res.dhikr.totalTasbeehCount}).`); }, true)} style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border py-3 flex-row items-center justify-center gap-2"><Download size={16} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-xs font-bold">استيراد نسخة احتياطية محفوظة</Text></Pressable>
          <Pressable disabled={busy} onPress={() => void run(async () => { setStatusMsg((await exportLocalBackupAsync()) ? 'تم تصدير النسخة الاحتياطية بنجاح ✓' : 'المشاركة غير متاحة.'); }, true)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border py-2.5 items-center"><Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">تصدير نسخة احتياطية سريعة</Text></Pressable>
          <Pressable disabled={busy} onPress={() => void run(async () => { const rep = await verifyQuranDatabaseIntegrity(); setStatusMsg(rep.verified ? `سلامة المصحف مؤكدة ✓ (${rep.edition} • ${rep.surahCount} سورة • ${rep.ayahCount} آية)` : 'تعذر التحقق الكامل من عدد الآيات؛ أعد تشغيل التطبيق.'); })} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border py-2.5 flex-row items-center justify-center gap-2"><CheckCircle2 size={15} color={theme.sage} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">فحص سلامة نص المصحف</Text></Pressable>
        </View>
        <Pressable disabled={busy} onPress={handleOpenResetConfirm} style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-2xl border py-2.5 items-center mb-2"><Text style={{ color: theme.coral }} className="text-xs font-black">تصفير بياناتي (البدء كجهاز جديد)</Text></Pressable>
        {statusMsg ? <Text style={{ color: theme.sage }} className="text-xs font-bold text-right leading-5">{statusMsg}</Text> : null}
      </SettingsBottomSheet>
      <NafsiConfirmModal
        visible={resetConfirmOpen}
        title="تصفير بياناتي (جهاز جديد)"
        message="سيتم مسح سجلات الصلاة والأوراد والتسبيح والعلامات للبدء من الصفر كجهاز جديد تماماً (يمكنك تصدير نسخة احتياطية أولاً). هل أنت متأكد؟"
        confirmLabel="نعم، صفّر البيانات"
        tone="coral"
        iconKind="warn"
        colors={theme}
        onCancel={handleCancelResetConfirm}
        onConfirm={handleConfirmReset}
      />
    </>
  );
}