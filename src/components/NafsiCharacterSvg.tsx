import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';
import Animated from 'react-native-reanimated';
import { CharacterGender } from '../storage/serenityStorage';

export type CharacterPose = 'resting' | 'walking' | 'tasbih' | 'dua';
type AnimatedViewStyle = React.ComponentProps<typeof Animated.View>['style'];

interface NafsiCharacterSvgProps {
  gender: CharacterGender;
  activePose: CharacterPose;
  skinTone: string;
  garmentMain: string;
  garmentShade: string;
  headwearColor: string;
  shumaghAccent: string;
  iqalColor: string;
  accentColor: string;
  shoeColor: string;
  bodyMotionStyle: AnimatedViewStyle;
  leftLegStyle: AnimatedViewStyle;
  rightLegStyle: AnimatedViewStyle;
  leftArmStyle: AnimatedViewStyle;
  rightArmStyle: AnimatedViewStyle;
  tasbihHandStyle: AnimatedViewStyle;
  duaArmsStyle: AnimatedViewStyle;
  groundShadowStyle: AnimatedViewStyle;
}

export const NafsiCharacterSvg: React.FC<NafsiCharacterSvgProps> = ({
  gender,
  activePose,
  skinTone,
  garmentMain,
  garmentShade,
  headwearColor,
  shumaghAccent,
  iqalColor,
  accentColor,
  shoeColor,
  bodyMotionStyle,
  leftLegStyle,
  rightLegStyle,
  leftArmStyle,
  rightArmStyle,
  tasbihHandStyle,
  duaArmsStyle,
  groundShadowStyle,
}) => {
  const renderHead = (cx: number, cy: number): React.ReactElement => {
    if (gender === 'girl') {
      return (
        <G>
          {/* الطرحة السعودية بطبقات ناعمة بدون ملامح وجه */}
          <Path
            d={`M ${cx - 12.2} ${cy + 5.5} C ${cx - 13.4} ${cy - 14.5} ${cx + 13.4} ${cy - 14.5} ${cx + 12.2} ${cy + 5.5} C ${cx + 16.5} ${cy + 18} ${cx + 21.5} ${cy + 26} ${cx + 18} ${cy + 38} Q ${cx} ${cy + 46} ${cx - 18} ${cy + 38} C ${cx - 21.5} ${cy + 26} ${cx - 16.5} ${cy + 18} ${cx - 12.2} ${cy + 5.5} Z`}
            fill={headwearColor}
            stroke={accentColor}
            strokeWidth="1.05"
          />
          <Path
            d={`M ${cx - 15.5} ${cy + 28} Q ${cx} ${cy + 36.5} ${cx + 15.5} ${cy + 28}`}
            fill="none"
            stroke={accentColor}
            strokeWidth="0.9"
            strokeOpacity="0.65"
          />
          <Path
            d={`M ${cx - 12} ${cy + 18} Q ${cx} ${cy + 23} ${cx + 12} ${cy + 18}`}
            fill="none"
            stroke={shoeColor}
            strokeWidth="0.9"
            strokeOpacity="0.5"
          />
          <Ellipse cx={cx} cy={cy} rx="7.3" ry="8.8" fill={skinTone} />
          <Path
            d={`M ${cx - 7.3} ${cy - 3.8} Q ${cx} ${cy - 9.4} ${cx + 7.3} ${cy - 3.8} Q ${cx} ${cy - 6.8} ${cx - 7.3} ${cy - 3.8} Z`}
            fill={shoeColor}
          />
        </G>
      );
    }

    return (
      <G>
        {/* الشماغ/الغترة السعودية المنسدلة بطيات واقعية + العقال + وجه خالٍ من الملامح */}
        <Path
          d={`M ${cx - 11.2} ${cy - 1} C ${cx - 12.4} ${cy - 16.2} ${cx + 12.4} ${cy - 16.2} ${cx + 11.2} ${cy - 1} L ${cx + 18.5} ${cy + 27} Q ${cx + 10.5} ${cy + 31.5} ${cx + 5} ${cy + 21.5} L ${cx} ${cy + 16.5} L ${cx - 5} ${cy + 21.5} Q ${cx - 10.5} ${cy + 31.5} ${cx - 18.5} ${cy + 27} Z`}
          fill={garmentMain}
          stroke={shumaghAccent}
          strokeWidth="1.05"
        />
        <Path
          d={`M ${cx - 9.2} ${cy - 10} Q ${cx} ${cy - 14.2} ${cx + 9.2} ${cy - 10} L ${cx + 15.5} ${cy + 23} Q ${cx + 9.5} ${cy + 26} ${cx + 6} ${cy + 18.5} L ${cx} ${cy + 14.5} L ${cx - 6} ${cy + 18.5} Q ${cx - 9.5} ${cy + 26} ${cx - 15.5} ${cy + 23} Z`}
          fill={shumaghAccent}
          fillOpacity="0.24"
        />
        <Path
          d={`M ${cx - 13} ${cy + 13} Q ${cx - 9} ${cy + 20} ${cx - 7} ${cy + 26}`}
          fill="none"
          stroke={shumaghAccent}
          strokeWidth="0.7"
          strokeOpacity="0.45"
        />
        <Path
          d={`M ${cx + 13} ${cy + 13} Q ${cx + 9} ${cy + 20} ${cx + 7} ${cy + 26}`}
          fill="none"
          stroke={shumaghAccent}
          strokeWidth="0.7"
          strokeOpacity="0.45"
        />
        <Ellipse cx={cx} cy={cy} rx="7.3" ry="8.7" fill={skinTone} />
        <Path
          d={`M ${cx - 9.6} ${cy - 8.5} Q ${cx} ${cy - 11.6} ${cx + 9.6} ${cy - 8.5}`}
          fill="none"
          stroke={iqalColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <Path
          d={`M ${cx - 8.8} ${cy - 6.5} Q ${cx} ${cy - 9.4} ${cx + 8.8} ${cy - 6.5}`}
          fill="none"
          stroke={iqalColor}
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </G>
    );
  };

  const renderPrayerMat = (): React.ReactElement => (
    <G>
      <Path
        d="M 114 193 Q 160 189 206 193 L 213 201 Q 160 205 107 201 Z"
        fill={shoeColor}
        stroke={accentColor}
        strokeWidth="1.1"
      />
      <Path
        d="M 124 195 Q 160 192 196 195 L 200 199 Q 160 202 120 199 Z"
        fill="none"
        stroke={accentColor}
        strokeWidth="0.75"
        strokeOpacity="0.65"
      />
    </G>
  );

  if (activePose === 'resting') {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 320 240">
          {/* فراش هادئ ووسادة ومصباح ليلي خافت */}
          <Path
            d="M 100 194 Q 160 190 220 194 L 226 202 Q 160 206 94 202 Z"
            fill={shoeColor}
            stroke={accentColor}
            strokeWidth="1"
          />
          <Path
            d="M 178 183 Q 196 177 210 185 Q 210 194 194 195 Q 176 193 178 183 Z"
            fill={garmentShade}
            stroke={accentColor}
            strokeWidth="0.7"
          />
          <Circle cx="86" cy="189" r="9" fill={accentColor} fillOpacity="0.16" />
          <Path d="M 83 195 L 89 195 L 88 187 L 84 187 Z" fill={accentColor} fillOpacity="0.75" />
        </Svg>

        <Animated.View style={[StyleSheet.absoluteFill, bodyMotionStyle]}>
          <Svg width="100%" height="100%" viewBox="0 0 320 240">
            <Path
              d="M 112 190 C 122 173 166 171 180 184 L 182 195 Q 146 198 112 194 Z"
              fill={gender === 'girl' ? headwearColor : garmentMain}
              stroke={accentColor}
              strokeWidth="1.1"
            />
            <Path d="M 132 181 Q 154 178 170 186" fill="none" stroke={accentColor} strokeWidth="0.85" strokeOpacity="0.45" />
            <Ellipse cx="192" cy="180" rx="8.2" ry="7.2" fill={skinTone} />
            {gender === 'girl' ? (
              <Path d="M 184 174 Q 196 170 201 180 Q 194 177 184 174 Z" fill={headwearColor} />
            ) : (
              <Path d="M 184 175 Q 195 171 200 179" fill="none" stroke={shumaghAccent} strokeWidth="1.7" />
            )}
          </Svg>
        </Animated.View>
      </View>
    );
  }

  if (activePose === 'tasbih' || activePose === 'dua') {
    const robeFill = gender === 'girl' ? headwearColor : garmentMain;
    const robeShade = gender === 'girl' ? shoeColor : garmentShade;
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 320 240">
          {renderPrayerMat()}
        </Svg>

        <Animated.View style={[StyleSheet.absoluteFill, bodyMotionStyle]}>
          <Svg width="100%" height="100%" viewBox="0 0 320 240">
            <Path d="M 156.5 123 L 156.5 132 L 163.5 132 L 163.5 123 Z" fill={skinTone} />
            <Path d="M 156.5 123 Q 160 126.5 163.5 123" fill="none" stroke={garmentShade} strokeWidth="1.4" />
            <Path
              d="M 145 133 C 149 129 171 129 175 133 L 178 175 Q 160 181 142 175 Z"
              fill={robeFill}
              stroke={accentColor}
              strokeWidth="1.1"
            />
            <Path
              d="M 131 183 Q 160 174 189 183 Q 192 193 160 194 Q 128 193 131 183 Z"
              fill={robeShade}
              stroke={accentColor}
              strokeWidth="1.1"
            />
            {renderHead(160, 115)}
          </Svg>

          {activePose === 'tasbih' ? (
            <>
              <Svg width="100%" height="100%" viewBox="0 0 320 240">
                <Path
                  d="M 145 134 C 139 140 137 154 140 169 L 146 169 C 145 156 146 144 148 137 Z"
                  fill={robeShade}
                  stroke={accentColor}
                  strokeWidth="0.85"
                />
                <Ellipse cx="143" cy="171" rx="3.2" ry="3.5" fill={skinTone} />
              </Svg>
              <Animated.View style={[StyleSheet.absoluteFill, tasbihHandStyle]}>
                <Svg width="100%" height="100%" viewBox="0 0 320 240">
                  <Path
                    d="M 175 134 C 182 138 186 148 183 155 C 180 159 173 158 167 155 L 168 150 C 173 152 177 152 178 149 C 179 145 176 140 172 137 Z"
                    fill={robeFill}
                    stroke={accentColor}
                    strokeWidth="0.85"
                  />
                  <Ellipse cx="165.5" cy="152.5" rx="3.5" ry="3.0" fill={skinTone} />
                  <Path d="M 163 155 Q 159 166 164 171 Q 169 166 166 155" fill="none" stroke={accentColor} strokeWidth="1.2" />
                  <Circle cx="162" cy="161" r="1.4" fill={accentColor} />
                  <Circle cx="164.5" cy="170" r="1.7" fill={accentColor} />
                  <Circle cx="166.5" cy="164" r="1.4" fill={accentColor} />
                </Svg>
              </Animated.View>
            </>
          ) : (
            <Animated.View style={[StyleSheet.absoluteFill, duaArmsStyle]}>
              <Svg width="100%" height="100%" viewBox="0 0 320 240">
                <Path d="M 145 134 C 136 139 132 147 133 152 C 135 155 141 151 144 140 Z" fill={robeShade} />
                <Path d="M 133 151 Q 129 142 133 135 L 138 137 Q 135 143 137 149 Z" fill={robeFill} stroke={accentColor} strokeWidth="0.85" />
                <Ellipse cx="135.5" cy="133" rx="3.5" ry="2.7" fill={skinTone} />

                <Path d="M 175 134 C 184 139 188 147 187 152 C 185 155 179 151 176 140 Z" fill={robeShade} />
                <Path d="M 187 151 Q 191 142 187 135 L 182 137 Q 185 143 183 149 Z" fill={robeFill} stroke={accentColor} strokeWidth="0.85" />
                <Ellipse cx="184.5" cy="133" rx="3.5" ry="2.7" fill={skinTone} />

                <Circle cx="135.5" cy="125" r="2.2" fill={accentColor} fillOpacity="0.85" />
                <Circle cx="184.5" cy="125" r="2.2" fill={accentColor} fillOpacity="0.85" />
              </Svg>
            </Animated.View>
          )}
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, groundShadowStyle]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 240">
          <Ellipse cx="160" cy="198" rx="26" ry="5.2" fill="#020617" fillOpacity="0.38" />
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, bodyMotionStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, leftLegStyle]}>
          <Svg width="100%" height="100%" viewBox="0 0 320 240">
            <Path d="M 152 178 L 150 194 L 156 194 L 157 178 Z" fill={garmentShade} />
            <Path d="M 145 194 Q 152 190 158 195 Q 158 198 145 198 Q 143 196 145 194 Z" fill={shoeColor} />
          </Svg>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, rightLegStyle]}>
          <Svg width="100%" height="100%" viewBox="0 0 320 240">
            <Path d="M 163 178 L 164 194 L 170 194 L 168 178 Z" fill={garmentShade} />
            <Path d="M 162 194 Q 168 190 175 194 Q 177 196 175 198 Q 162 198 162 195 Z" fill={shoeColor} />
          </Svg>
        </Animated.View>

        <Svg width="100%" height="100%" viewBox="0 0 320 240">
          <Defs>
            <LinearGradient id="walkRobeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={gender === 'girl' ? headwearColor : garmentMain} />
              <Stop offset="55%" stopColor={gender === 'girl' ? headwearColor : garmentMain} />
              <Stop offset="100%" stopColor={gender === 'girl' ? shoeColor : garmentShade} />
            </LinearGradient>
          </Defs>
          <Path d="M 156 104 L 156 113 L 164 113 L 164 104 Z" fill={skinTone} />
          <Path
            d={
              gender === 'girl'
                ? 'M 145 114 C 149 110 171 110 175 114 L 173 140 L 183 187 Q 160 192 137 187 L 147 140 Z'
                : 'M 143 114 C 148 110 172 110 177 114 L 173 144 L 177 183 Q 160 187 143 183 L 147 144 Z'
            }
            fill="url(#walkRobeGrad)"
            stroke={accentColor}
            strokeWidth="1.1"
          />
          {gender === 'boy' && (
            <>
              <Path d="M 155 111 L 160 118 L 165 111" fill="none" stroke={accentColor} strokeWidth="1.2" />
              <Path d="M 160 118 L 160 134" stroke={accentColor} strokeWidth="1" strokeOpacity="0.7" />
            </>
          )}
          {renderHead(160, 96)}
        </Svg>

        <Animated.View style={[StyleSheet.absoluteFill, leftArmStyle]}>
          <Svg width="100%" height="100%" viewBox="0 0 320 240">
            <Path
              d="M 144 114 C 139 116 135 129 134 146 L 140 147 C 142 132 145 122 148 117 Z"
              fill={gender === 'girl' ? shoeColor : garmentShade}
              stroke={accentColor}
              strokeWidth="0.9"
            />
            <Ellipse cx="137" cy="149" rx="3.3" ry="3.9" fill={skinTone} />
          </Svg>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, rightArmStyle]}>
          <Svg width="100%" height="100%" viewBox="0 0 320 240">
            <Path
              d="M 176 114 C 181 116 185 129 186 146 L 180 147 C 178 132 175 122 172 117 Z"
              fill={gender === 'girl' ? headwearColor : garmentMain}
              stroke={accentColor}
              strokeWidth="0.9"
            />
            <Ellipse cx="183" cy="149" rx="3.3" ry="3.9" fill={skinTone} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
};
