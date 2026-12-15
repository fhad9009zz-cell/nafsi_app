import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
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
  const [showAdv, setShowAdv] = useState(false);

  const smartHapticOn = prefs.hapticOnEachTasbih || prefs.hapticOnMilestone;

  return (
    <SettingsBottomSheet visible={visible} title="التزكية والخصوصية والأمان" onClose={onClose}>
      <SettingToggleRow label="قفل التطبيق بالبصمة / رمز الجهاز" hint="لحماية خصوصيتك وأقسام التزكية وغض البصر." value={prefs.biometricLockEnabled} onValueChange={(v) => prefs.updatePrefs({ biometricLockEnabled: v })} />
      <SettingToggleRow label="إخفاء العدادات والأرقام السريع" value={prefs.discreetHideCounters} onValueChange={(v) => prefs.updatePrefs({ discreetHideCounters: v })} />
      <SettingToggleRow label="نبض الأمة العام (مجهول الهوية)" hint="عدّاد لحظي مجهول الهوية — لا يرسل ولا يزامن صلاتك أو وردك أو أي عبادة مع أي أحد." value={prefs.contributeUmmahPulse} onValueChange={(v) => prefs.updatePrefs({ contributeUmmahPulse: v })} />
      <SettingToggleRow
        label="اهتزاز الأنامل التلقائي بالتسبيح وعند 33 و 100"
        value={smartHapticOn}
        onValueChange={(v) => prefs.updatePrefs({ hapticOnEachTasbih: v, hapticOnMilestone: v })}
      />

      <Pressable onPress={() => setShowAdv((v) => !v)} className="flex-row items-center justify-between py-3">
        <Text style={{ color: theme.textMuted }} className="text-xs font-bold">خيارات التسبيح التفصيلية</Text>
        {showAdv ? <ChevronUp size={16} color={theme.textMuted} /> : <ChevronDown size={16} color={theme.textMuted} />}
      </Pressable>

      {showAdv ? (
        <View>
          <SettingToggleRow label="اهتزاز كل نقرة" value={prefs.hapticOnEachTasbih} onValueChange={(v) => prefs.updatePrefs({ hapticOnEachTasbih: v })} />
          <SettingToggleRow label="نبضة إتمام 33 و 100 فقط" value={prefs.hapticOnMilestone} onValueChange={(v) => prefs.updatePrefs({ hapticOnMilestone: v })} />
          <SettingToggleRow label="التدوير التلقائي لصيغ دبر الصلاة الأربع" value={prefs.rotateAfterPrayerFormulas} onValueChange={(v) => prefs.updatePrefs({ rotateAfterPrayerFormulas: v })} />
          <SettingToggleRow label="إظهار دليل الأنامل الـ 12" value={prefs.showPhalangesGuide} onValueChange={(v) => prefs.updatePrefs({ showPhalangesGuide: v })} />
        </View>
      ) : null}

      <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 mt-3 mb-3 flex-row items-start gap-2">
        <ShieldCheck size={16} color={theme.sage} />
        <Text style={{ color: theme.textSecondary }} className="flex-1 text-[11px] text-right leading-5">
          فتوى 109125: سجل التزكية والختمات محلي وسري 100% بلا تنافس علني.
        </Text>
      </View>

      <SectionLinksStrip titleAr="الانتقال السريع للأقسام" links={TAZKIYAH_LINKS} />
    </SettingsBottomSheet>
  );
}
