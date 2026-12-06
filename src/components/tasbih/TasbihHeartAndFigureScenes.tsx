import React from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  Line,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
  Path,
} from 'react-native-svg';
import { TasbihSceneArchetype } from '../../data/tasbihScenesData';

interface TasbihHeartAndFigureScenesProps {
  archetype: TasbihSceneArchetype;
  progress: number;
  count: number;
  accent: string;
  secondaryAccent: string;
  isDark: boolean;
}

export const TasbihHeartAndFigureScenes: React.FC<TasbihHeartAndFigureScenesProps> = ({
  archetype,
  progress,
  count,
  accent,
  secondaryAccent,
  isDark,
}) => {
  const bg = isDark ? '#050914' : '#F1F5F9';
  const figureFill = isDark ? '#E2E8F0' : '#1E293B';
  const gold = '#F5C451';
  const cyan = '#38BDF8';
  const violet = '#A78BFA';

  if (archetype === 'majlis-five-effects') {
    const stage = Math.min(5, count);
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={bg} />
        {/* أثر 3: شعاع السماء والنجوم */}
        {stage >= 3 && (
          <>
            <Polygon points="160,12 108,130 212,130" fill={gold} fillOpacity="0.16" />
            <Polygon points="120,24 123,30 120,36 117,30" fill={gold} />
            <Polygon points="200,24 203,30 200,36 197,30" fill={gold} />
          </>
        )}
        {/* أثر 2: سحابة السكينة البيضاء */}
        {stage >= 2 && (
          <Path
            d="M 88 54 Q 108 32 136 40 Q 160 22 184 40 Q 212 32 232 54 Q 242 64 224 70 L 96 70 Q 78 64 88 54 Z"
            fill={cyan}
            fillOpacity="0.22"
          />
        )}
        {/* أثر 1 و 4: هالات نور محيطة بالمجلس تتسع للجميع (بلا رسم ملائكة) */}
        <Circle
          cx="160"
          cy="128"
          r={stage >= 4 ? 76 : 56}
          fill="none"
          stroke={stage >= 1 ? gold : secondaryAccent}
          strokeWidth={stage >= 1 ? '2.2' : '1'}
          strokeDasharray={stage >= 1 ? undefined : '4 5'}
        />
        {/* جلساء بلا ملامح وجه أو عيون */}
        {[128, 160, 192].map((cx) => (
          <React.Fragment key={`member-${cx}`}>
            <Circle cx={cx} cy="112" r="7" fill={figureFill} />
            <Path d={`M ${cx - 10} 138 C ${cx - 10} 122, ${cx + 10} 122, ${cx + 10} 138 Z`} fill={figureFill} />
          </React.Fragment>
        ))}
        {/* أثر 4: الجليس المقترب ينضم لدائرة النور */}
        {stage >= 4 && (
          <>
            <Circle cx="232" cy="116" r="6.5" fill={cyan} />
            <Path d="M 223 140 C 223 125, 241 125, 241 140 Z" fill={cyan} />
          </>
        )}
        {/* أثر 5: تحول الحصى الداكن إلى لآلئ ذهبية */}
        {[92, 118, 202, 228].map((px) => (
          <Circle
            key={`pearl-${px}`}
            cx={px}
            cy="168"
            r="4.5"
            fill={stage >= 5 ? gold : '#475569'}
          />
        ))}
      </Svg>
    );
  }

  if (archetype === 'four-stage-shield' || archetype === 'four-chains-free') {
    const isFull = archetype === 'four-stage-shield';
    const chainsLeft = isFull ? Math.max(0, 10 - Math.floor(progress * 10)) : Math.max(0, 4 - Math.floor(progress * 4));
    const shieldReady = isFull ? progress >= 0.5 : progress >= 0.7;
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={bg} />
        {/* شخصية مجردة بلا ملامح */}
        <Circle cx="160" cy="86" r="10" fill={figureFill} />
        <Path d="M 145 142 C 145 104, 175 104, 175 142 Z" fill={figureFill} />
        {/* درع/قبة الحفظ الضوئية */}
        <Circle
          cx="160"
          cy="112"
          r={48 + progress * 12}
          fill={shieldReady ? cyan : 'none'}
          fillOpacity={shieldReady ? 0.14 : 0}
          stroke={shieldReady ? accent : '#475569'}
          strokeWidth={shieldReady ? '2.8' : '1.2'}
        />
        {/* حلقات القيود تتفكك */}
        {Array.from({ length: chainsLeft }).map((_, idx) => (
          <Ellipse
            key={`chain-${idx}`}
            cx={52 + idx * 24}
            cy="168"
            rx="8"
            ry="4"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="2"
          />
        ))}
      </Svg>
    );
  }

  if (archetype === 'living-heart-home' || archetype === 'heart-cloud-clear') {
    const cloudGap = progress * 58;
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Defs>
          <RadialGradient id="heartGlowBg" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={accent} stopOpacity={String(0.18 + progress * 0.55)} />
            <Stop offset="100%" stopColor={bg} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="320" height="200" fill={bg} />
        <Circle cx="160" cy="102" r="76" fill="url(#heartGlowBg)" />
        {/* بيت هندسي منير */}
        {archetype === 'living-heart-home' && (
          <Path
            d="M 102 106 L 160 54 L 218 106 L 218 164 L 102 164 Z"
            fill="none"
            stroke={progress > 0.4 ? gold : '#475569'}
            strokeWidth="2.2"
          />
        )}
        {/* قلب هندسي ينير */}
        <Path
          d="M 160 134 C 160 134 128 112 128 92 C 128 80 138 72 148 72 C 155 72 158 77 160 81 C 162 77 165 72 172 72 C 182 72 192 80 192 92 C 192 112 160 134 160 134 Z"
          fill={accent}
          fillOpacity={0.22 + progress * 0.72}
          stroke={accent}
          strokeWidth="2"
        />
        {/* غيم الغين ينقشع */}
        {archetype === 'heart-cloud-clear' && progress < 0.98 && (
          <>
            <Ellipse cx={130 - cloudGap} cy="96" rx="28" ry="15" fill="#64748B" fillOpacity={0.65 * (1 - progress)} />
            <Ellipse cx={190 + cloudGap} cy="108" rx="28" ry="15" fill="#64748B" fillOpacity={0.65 * (1 - progress)} />
          </>
        )}
      </Svg>
    );
  }

  if (archetype === 'cracked-light-vessel') {
    const sealed = Math.min(3, count);
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={bg} />
        <Circle cx="160" cy="100" r="56" fill={violet} fillOpacity={0.14 + progress * 0.3} stroke={gold} strokeWidth="2.2" />
        {[
          'M 140 62 L 148 84 L 138 104',
          'M 162 56 L 168 82 L 158 110',
          'M 180 68 L 174 96 L 184 120',
        ].map((d, idx) => (
          <Path
            key={`crack-${idx}`}
            d={d}
            fill="none"
            stroke={idx < sealed ? gold : '#475569'}
            strokeWidth={idx < sealed ? '2.5' : '1.5'}
            strokeOpacity={idx < sealed ? 0.95 : 0.7}
          />
        ))}
      </Svg>
    );
  }

  if (archetype === 'mihrab-sujood' || archetype === 'between-sujood') {
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={bg} />
        {/* محراب وقوس هادئ */}
        <Path
          d="M 100 176 L 100 84 Q 160 22 220 84 L 220 176 Z"
          fill={isDark ? '#0D152B' : '#E2E8F0'}
          stroke={gold}
          strokeWidth="2"
        />
        <Circle cx="160" cy="78" r={24 + progress * 24} fill={accent} fillOpacity={0.18 + progress * 0.35} />
        {/* سجادة صلاة وشخصية بلا ملامح */}
        <Rect x="122" y="138" width="76" height="26" rx="4" fill={secondaryAccent} fillOpacity="0.4" />
        <Circle cx="160" cy="116" r="8" fill={figureFill} />
        <Path d="M 147 146 C 147 126, 173 126, 173 146 Z" fill={figureFill} />
      </Svg>
    );
  }

  if (archetype === 'sayyid-gate') {
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 200">
        <Rect x="0" y="0" width="320" height="200" fill={bg} />
        <Circle cx="70" cy="54" r="14" fill={gold} fillOpacity="0.85" />
        <Path d="M 248 42 A 12 12 0 0 0 248 66 A 15 15 0 0 1 248 42 Z" fill={cyan} />
        <Path
          d="M 116 176 L 116 86 Q 160 32 204 86 L 204 176 Z"
          fill={gold}
          fillOpacity={0.14 + progress * 0.4}
          stroke={gold}
          strokeWidth="2.5"
        />
      </Svg>
    );
  }

  // multiply-ten / majlis-rain / peaceful-sunset-scroll / inner-outer-light
  const sparkCount = Math.min(12, Math.max(1, count));
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 200">
      <Rect x="0" y="0" width="320" height="200" fill={bg} />
      <Circle cx="160" cy="100" r={40 + progress * 46} fill={accent} fillOpacity={0.16 + progress * 0.45} />
      <Rect x="108" y="48" width="104" height="104" rx="12" fill="none" stroke={gold} strokeWidth="2" />
      {Array.from({ length: sparkCount }).map((_, idx) => (
        <Circle
          key={`sp-${idx}`}
          cx={122 + (idx % 4) * 25}
          cy={70 + Math.floor(idx / 4) * 28}
          r="5"
          fill={idx % 2 === 0 ? gold : cyan}
        />
      ))}
    </Svg>
  );
};
