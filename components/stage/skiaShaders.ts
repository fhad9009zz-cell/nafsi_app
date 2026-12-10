import { Skia } from '@shopify/react-native-skia';

export function hexToRgba(hex: string, alpha = 1): [number, number, number, number] {
  'worklet';
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0.9, 0.8, 0.5, alpha];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha];
}

export const SKY_ATMOSPHERE_EFFECT = Skia.RuntimeEffect.Make(`
  uniform float2 resolution;
  uniform float time;
  uniform float evolution;
  uniform float aura;
  layout(color) uniform vec4 colTop;
  layout(color) uniform vec4 colMid;
  layout(color) uniform vec4 colBot;
  layout(color) uniform vec4 colGlow;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
    return v;
  }

  half4 main(float2 xy) {
    vec2 uv = xy / max(resolution, vec2(1.0));
    vec3 topLin = toLinearSrgb(colTop.rgb);
    vec3 midLin = toLinearSrgb(colMid.rgb);
    vec3 botLin = toLinearSrgb(colBot.rgb);
    vec3 glowLin = toLinearSrgb(colGlow.rgb);
    vec3 sky = mix(topLin, midLin, smoothstep(0.0, 0.52, uv.y));
    sky = mix(sky, botLin, smoothstep(0.45, 0.96, uv.y));
    float mist = fbm(vec2(uv.x * 3.4 + time * 0.025, uv.y * 4.2 - time * 0.012));
    float horizonMask = exp(-pow((uv.y - 0.48) * 3.6, 2.0));
    float cloudMask = smoothstep(0.38, 0.85, mist) * (1.0 - smoothstep(0.55, 0.85, uv.y));
    sky += glowLin * (horizonMask * (0.18 + aura * 0.22 + evolution * 0.04) + cloudMask * 0.09);
    return half4(fromLinearSrgb(clamp(sky, 0.0, 1.25)), 1.0);
  }
`);

export const GOD_RAYS_EFFECT = Skia.RuntimeEffect.Make(`
  uniform float2 resolution;
  uniform float2 lightPos;
  uniform float time;
  uniform float aura;
  uniform float isNight;
  layout(color) uniform vec4 rayColor;
  layout(color) uniform vec4 coreColor;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

  half4 main(float2 xy) {
    float mDim = max(min(resolution.x, resolution.y), 1.0);
    vec2 p = (xy - lightPos) / mDim;
    float dist = length(p);
    float flicker = 0.94 + 0.06 * sin(time * 4.4 + p.x * 8.0);
    float sdfCore = exp(-dist * 12.5) * flicker;
    float sdfHalo = exp(-dist * 3.3);
    vec2 delta = (lightPos - xy) / 24.0;
    vec2 samplePt = xy + delta * (0.35 * hash(xy * 0.1 + time));
    float rays = 0.0; float decay = 1.0;
    for (int i = 0; i < 24; i++) {
      samplePt += delta;
      float d = length((samplePt - lightPos) / mDim);
      float streak = 0.55 + 0.45 * sin(atan(samplePt.y - lightPos.y, samplePt.x - lightPos.x) * 9.0 + time * 0.35);
      rays += exp(-d * 4.2) * streak * decay * 0.048;
      decay *= 0.935;
    }
    float hg = 0.65 + 0.35 * clamp(1.0 - dist * 1.4, 0.0, 1.0);
    vec3 rayLin = toLinearSrgb(rayColor.rgb);
    vec3 coreLin = toLinearSrgb(coreColor.rgb);
    float rayWeight = (0.28 + aura * 0.36 + isNight * 0.16) * hg;
    vec3 lin = coreLin * sdfCore * 0.95 + rayLin * (sdfHalo * 0.42 + rays * rayWeight);
    float alpha = clamp(sdfCore * 0.85 + sdfHalo * 0.32 + rays * rayWeight, 0.0, 0.88);
    return half4(fromLinearSrgb(lin) * alpha, alpha);
  }
`);
