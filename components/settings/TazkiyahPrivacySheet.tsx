import { ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { SectionLinksStrip, type SectionCrossLink } from '@/components/SectionLinksStrip';
import { SettingsBottomSheet, SettingToggleRow } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

const TAZKIYAH_LINKS: readonly SectionCrossLink[] = [
  { labelAr: 'الأنامل والتسبيح', pathname: '/tasbih', tone: 'sage' },
  { labelAr: 'الأدعية والأذكار', pathname: '/duas', tone: 'gold' },
  { labelAr: 'غض البصر', pathname: '/gaze', tone: 'sky' },
  { labelAr: 'العفة والستر', pathname: '/modesty', tone: 'violet' },
  { labelAr: 'الرقية والتحصين', pathname: '/ruqyah', tone: 'coral' },
];

export function TazkiyahPrivacySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const prefs = useAppPrefsStore();

  return (
    <SettingsBottomSheet visible={visible} title="التزكية والأنامل والخصوصية النفسية" onClose={onClose}>
      <SettingToggleRow label="اهتزاز لطيف مع كل تسبيحة" value={prefs.hapticOnEachTasbih} onValueChange={(v) => prefs.updatePrefs({ hapticOnEachTasbih: v })} />
      <SettingToggleRow label="نبضة مميزة عند إتمام 33 و 100" value={prefs.hapticOnMilestone} onValueChange={(v) => prefs.updatePrefs({ hapticOnMilestone: v })} />
      <SettingToggleRow label="التدوير التلقائي لصيغ دبر الصلاة الأربع" hint="معتمدة ومتحققة بدون 11×3." value={prefs.rotateAfterPrayerFormulas} onValueChange={(v) => prefs.updatePrefs({ rotateAfterPrayerFormulas: v })} />
      <SettingToggleRow label="إظهار دليل الأنامل الـ 12 (بديل الخرز)" value={prefs.showPhalangesGuide} onValueChange={(v) => prefs.updatePrefs({ showPhalangesGuide: v })} />
      <SettingToggleRow label="قفل التطبيق بالبصمة / رمز الجهاز" hint="يحمي سجل المحاسبة السري وغض البصر." value={prefs.biometricLockEnabled} onValueChange={(v) => prefs.updatePrefs({ biometricLockEnabled: v })} />
      <SettingToggleRow label="وضع الإخفاء السريع للأرقام الشخصية" value={prefs.discreetHideCounters} onValueChange={(v) => prefs.updatePrefs({ discreetHideCounters: v })} />
      <SettingToggleRow label="المساهمة المجهولة في نبض الأمة (ummahPulse)" hint="عداد تواجد عام مجهول الهوية بلا أسماء." value={prefs.contributeUmmahPulse} onValueChange={(v) => prefs.updatePrefs({ contributeUmmahPulse: v })} />

      <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 mt-4 mb-3 flex-row items-start gap-2">
        <ShieldCheck size={16} color={theme.sage} />
        <Text style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right leading-5">
          ضابط المحاسبة (فتوى 109125): سجل التزكية والختمات محلي وسري 100%؛ يمنع أي تنافس علني أو تفاخر.
        </Text>
      </View>

      <SectionLinksStrip titleAr="الانتقال السريع لأقسام التزكية والتحصين" links={TAZKIYAH_LINKS} />
    </SettingsBottomSheet>
  );
}
