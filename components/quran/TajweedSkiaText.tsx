import {
  Canvas,
  Group,
  Paragraph,
  Path,
  Skia,
  TextAlign,
  TextDirection,
  useFonts,
  type SkParagraph,
  type SkPath,
  type SkPathBuilder,
  type SkRect,
  type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, Text, View, type GestureResponderEvent } from 'react-native';
import { getTajweedRuleColor, getTajweedRuleMeta } from '@/data/tajweedGlossary';
import { analyzeTajweedUthmani } from '@/lib/tajweedEngine';
import type { TajweedPaletteId, TajweedSpan } from '@/types/quran';

export interface SkiaAyahSegment {
  key: string;
  surah: number;
  ayah: number;
  text: string;
  ayahEndText: string;
  isHighlighted?: boolean;
  numberColor?: string;
  themeBgColor?: string | null;
}

export interface TajweedTapHit {
  surah: number;
  ayah: number;
  span?: TajweedSpan;
}

interface TajweedSkiaTextProps {
  segments: SkiaAyahSegment[];
  fontSize: number;
  lineMultiplier?: number;
  fixedWidth?: number;
  inkColor: string;
  ayahNumberColor: string;
  highlightColor?: string;
  paletteId: TajweedPaletteId;
  isNight: boolean;
  tajweedEnabled: boolean;
  showUnderlines: boolean;
  textAlign?: 'right' | 'center' | 'justify';
  fontMgr: SkTypefaceFontProvider | null;
  onTapHit?: (hit: TajweedTapHit) => void;
}

export function useQuranSkiaFont(): SkTypefaceFontProvider | null {
  return useFonts({ UthmanicHafs: [require('@/assets/fonts/UthmanicHafs.ttf')] });
}

function toSkiaAlign(align: 'right' | 'center' | 'justify'): TextAlign {
  if (align === 'center') return TextAlign.Center;
  if (align === 'justify') return TextAlign.Justify;
  return TextAlign.Right;
}

function buildSingleParagraph(
  text: string,
  colorHex: string,
  fontSize: number,
  heightMultiplier: number,
  align: TextAlign,
  fontMgr: SkTypefaceFontProvider,
  width: number
): SkParagraph {
  const builder = Skia.ParagraphBuilder.Make(
    { textAlign: align, textDirection: TextDirection.RTL },
    fontMgr
  );
  builder.pushStyle({
    color: Skia.Color(colorHex),
    fontFamilies: ['UthmanicHafs'],
    fontSize,
    heightMultiplier,
    letterSpacing: 0,
  });
  builder.addText(text);
  builder.pop();
  const para = builder.build();
  para.layout(width);
  return para;
}

export function computeAutoFitMushafFontSize(
  sectionTexts: string[],
  width: number,
  availableHeight: number,
  fontMgr: SkTypefaceFontProvider | null,
  lineMultiplier = 1.64
): { fontSize: number; fitsWithoutScroll: boolean } {
  if (width <= 20 || availableHeight <= 60 || sectionTexts.length === 0) {
    return { fontSize: 22, fitsWithoutScroll: true };
  }
  const totalChars = sectionTexts.reduce((acc, s) => acc + s.length, 0);
  if (Platform.OS === 'web' || !fontMgr) {
    const est = Math.sqrt((width * availableHeight) / Math.max(80, totalChars * 0.94));
    const clamped = Math.max(14, Math.min(29, Math.floor(est * 2) / 2));
    return { fontSize: clamped, fitsWithoutScroll: est >= 14 };
  }
  const measureAt = (fs: number): number => {
    let totalH = 0;
    for (let i = 0; i < sectionTexts.length; i += 1) {
      const txt = sectionTexts[i];
      if (!txt) continue;
      const p = buildSingleParagraph(txt, '#000000', fs, lineMultiplier, TextAlign.Justify, fontMgr, width);
      totalH += Math.ceil(p.getHeight()) + 6;
      if (i > 0) totalH += 8;
    }
    return totalH;
  };
  let lo = 13.5;
  let hi = 30.0;
  let best = 0;
  for (let step = 0; step < 8; step += 1) {
    const mid = (lo + hi) / 2;
    if (measureAt(mid) <= availableHeight) {
      best = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  if (best === 0) return { fontSize: 14, fitsWithoutScroll: false };
  return { fontSize: Math.max(13.5, Math.min(30, Math.floor(best * 2) / 2)), fitsWithoutScroll: true };
}

function appendRectWithMargin(builder: SkPathBuilder, rect: SkRect, padY: number): void {
  builder.addRect(Skia.XYWHRect(rect.x, Math.max(0, rect.y - padY), rect.width, rect.height + padY * 2));
}

function appendUnderlineForRect(
  builder: SkPathBuilder,
  rect: SkRect,
  style: 'wavy' | 'dotted' | 'double' | 'solid'
): void {
  const baseY = rect.y + rect.height - 2;
  const x0 = rect.x;
  const x1 = rect.x + rect.width;
  if (rect.width <= 1) return;
  if (style === 'solid') {
    builder.moveTo(x0, baseY);
    builder.lineTo(x1, baseY);
  } else if (style === 'double') {
    builder.moveTo(x0, baseY - 2);
    builder.lineTo(x1, baseY - 2);
    builder.moveTo(x0, baseY + 1);
    builder.lineTo(x1, baseY + 1);
  } else if (style === 'dotted') {
    for (let x = x0; x < x1 - 1; x += 4.5) {
      builder.moveTo(x, baseY);
      builder.lineTo(Math.min(x + 2, x1), baseY);
    }
  } else if (style === 'wavy') {
    builder.moveTo(x0, baseY);
    let up = true;
    for (let x = x0 + 3; x <= x1; x += 3) {
      builder.lineTo(x, up ? baseY - 1.8 : baseY + 1.2);
      up = !up;
    }
  }
}

export const TajweedSkiaText = React.memo(function TajweedSkiaText({
  segments,
  fontSize,
  lineMultiplier = 1.9,
  fixedWidth,
  inkColor,
  ayahNumberColor,
  highlightColor = 'rgba(184, 146, 74, 0.22)',
  paletteId,
  isNight,
  tajweedEnabled,
  showUnderlines,
  textAlign = 'justify',
  fontMgr,
  onTapHit,
}: TajweedSkiaTextProps) {
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const activeWidth = typeof fixedWidth === 'number' && fixedWidth > 10 ? Math.floor(fixedWidth) : measuredWidth;

  const structuralKey = useMemo(() => {
    let key = '';
    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      key += `${seg.key}\u0001${seg.surah}\u0001${seg.ayah}\u0001${seg.text}\u0001${seg.ayahEndText}\u0001${seg.numberColor ?? ''}\u0001${seg.themeBgColor ?? ''}\u0002`;
    }
    return key;
  }, [segments]);

  const highlightKey = useMemo(() => {
    let key = '';
    for (let i = 0; i < segments.length; i += 1) {
      if (segments[i].isHighlighted) {
        key += key ? `,${i}` : `${i}`;
      }
    }
    return key;
  }, [segments]);

  const compiled = useMemo(() => {
    const segPositions: {
      surah: number;
      ayah: number;
      numberColor?: string;
      themeBgColor?: string | null;
      start: number;
      end: number;
      numStart: number;
      numEnd: number;
    }[] = [];
    const shiftedSpans: {
      span: TajweedSpan;
      surah: number;
      ayah: number;
      color: string;
      underlineStyle: 'none' | 'wavy' | 'dotted' | 'double' | 'solid';
    }[] = [];
    let fullText = '';
    for (let idx = 0; idx < segments.length; idx += 1) {
      const seg = segments[idx];
      if (idx > 0) fullText += ' ';
      const segStart = fullText.length;
      fullText += seg.text;
      const numStart = fullText.length + 1;
      fullText += ` ${seg.ayahEndText}`;
      const numEnd = fullText.length;
      segPositions.push({
        surah: seg.surah,
        ayah: seg.ayah,
        numberColor: seg.numberColor,
        themeBgColor: seg.themeBgColor,
        start: segStart,
        end: numEnd,
        numStart,
        numEnd,
      });
      if (tajweedEnabled) {
        for (const sp of analyzeTajweedUthmani(seg.text)) {
          shiftedSpans.push({
            span: { start: segStart + sp.start, end: segStart + sp.end, rule: sp.rule, wordText: sp.wordText },
            surah: seg.surah,
            ayah: seg.ayah,
            color: getTajweedRuleColor(sp.rule, paletteId, isNight),
            underlineStyle: getTajweedRuleMeta(sp.rule).underlineStyle,
          });
        }
      }
    }
    return { fullText, segPositions, shiftedSpans };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNight, paletteId, structuralKey, tajweedEnabled]);

  const skiaScene = useMemo(() => {
    if (Platform.OS === 'web' || !fontMgr || activeWidth <= 10 || !compiled.fullText) return null;
    const align = toSkiaAlign(textAlign);
    const basePara = buildSingleParagraph(compiled.fullText, inkColor, fontSize, lineMultiplier, align, fontMgr, activeWidth);
    const height = Math.max(24, Math.ceil(basePara.getHeight()) + 6);
    const themeBgMap = new Map<string, SkPathBuilder>();
    for (const pos of compiled.segPositions) {
      if (pos.themeBgColor) {
        let tb = themeBgMap.get(pos.themeBgColor);
        if (!tb) {
          tb = Skia.PathBuilder.Make();
          themeBgMap.set(pos.themeBgColor, tb);
        }
        for (const r of basePara.getRectsForRange(pos.start, pos.end)) appendRectWithMargin(tb, r, 1);
      }
    }
    const colorClipMap = new Map<string, SkPathBuilder>();
    const underlineMap = new Map<string, SkPathBuilder>();
    const ensureColor = (col: string) => {
      let b = colorClipMap.get(col);
      if (!b) {
        b = Skia.PathBuilder.Make();
        colorClipMap.set(col, b);
      }
      return b;
    };
    for (const pos of compiled.segPositions) {
      const b = ensureColor(pos.numberColor ?? ayahNumberColor);
      for (const r of basePara.getRectsForRange(pos.numStart, pos.numEnd)) appendRectWithMargin(b, r, 6);
    }
    for (const item of compiled.shiftedSpans) {
      const b = ensureColor(item.color);
      for (const r of basePara.getRectsForRange(item.span.start, item.span.end)) {
        appendRectWithMargin(b, r, 8);
        if (showUnderlines && item.underlineStyle !== 'none') {
          let ub = underlineMap.get(item.color);
          if (!ub) {
            ub = Skia.PathBuilder.Make();
            underlineMap.set(item.color, ub);
          }
          appendUnderlineForRect(ub, r, item.underlineStyle);
        }
      }
    }
    return {
      basePara,
      height,
      themeBgLayers: Array.from(themeBgMap.entries()).map(([bgColor, b]) => ({ bgColor, path: b.detach() })),
      colorLayers: Array.from(colorClipMap.entries()).map(([colorHex, cb]) => ({
        colorHex,
        clipPath: cb.detach() as SkPath,
        para: buildSingleParagraph(compiled.fullText, colorHex, fontSize, lineMultiplier, align, fontMgr, activeWidth),
      })),
      underlineLayers: Array.from(underlineMap.entries()).map(([colorHex, ub]) => ({ colorHex, path: ub.detach() })),
    };
  }, [activeWidth, ayahNumberColor, compiled, fontMgr, fontSize, inkColor, lineMultiplier, showUnderlines, textAlign]);

  const highlightPath = useMemo(() => {
    if (!skiaScene || !highlightKey) return null;
    const highlightBuilder = Skia.PathBuilder.Make();
    let hasHighlight = false;
    const indices = highlightKey.split(',');
    for (let i = 0; i < indices.length; i += 1) {
      const pos = compiled.segPositions[Number(indices[i])];
      if (!pos) continue;
      for (const r of skiaScene.basePara.getRectsForRange(pos.start, pos.end)) {
        appendRectWithMargin(highlightBuilder, r, 2);
        hasHighlight = true;
      }
    }
    return hasHighlight ? highlightBuilder.detach() : null;
  }, [compiled.segPositions, highlightKey, skiaScene]);

  const handleCanvasPress = (e: GestureResponderEvent) => {
    if (!onTapHit) return;
    if (!skiaScene) {
      if (segments[0]) onTapHit({ surah: segments[0].surah, ayah: segments[0].ayah });
      return;
    }
    const idx = skiaScene.basePara.getGlyphPositionAtCoordinate(e.nativeEvent.locationX, e.nativeEvent.locationY);
    if (tajweedEnabled) {
      const matched = compiled.shiftedSpans.find((s) => idx >= s.span.start - 1 && idx <= s.span.end + 1);
      if (matched) {
        onTapHit({ surah: matched.surah, ayah: matched.ayah, span: matched.span });
        return;
      }
    }
    const segHit = compiled.segPositions.find((p) => idx >= p.start && idx <= p.end) ?? compiled.segPositions[0];
    if (segHit) onTapHit({ surah: segHit.surah, ayah: segHit.ayah });
  };

  return (
    <View
      onLayout={typeof fixedWidth === 'number' ? undefined : (e) => {
        const w = Math.floor(e.nativeEvent.layout.width);
        if (w > 10 && Math.abs(w - measuredWidth) >= 2) setMeasuredWidth(w);
      }}
      className="w-full"
    >
      {skiaScene ? (
        <Pressable onPress={handleCanvasPress}>
          <Canvas style={{ width: activeWidth, height: skiaScene.height }}>
            {skiaScene.themeBgLayers.map((tb) => (
              <Path key={tb.bgColor} path={tb.path} color={tb.bgColor} />
            ))}
            {highlightPath ? <Path path={highlightPath} color={highlightColor} /> : null}
            <Paragraph paragraph={skiaScene.basePara} x={0} y={0} width={activeWidth} />
            {skiaScene.colorLayers.map((layer) => (
              <Group key={layer.colorHex} clip={layer.clipPath}>
                <Paragraph paragraph={layer.para} x={0} y={0} width={activeWidth} />
              </Group>
            ))}
            {skiaScene.underlineLayers.map((u) => (
              <Path key={`u-${u.colorHex}`} path={u.path} color={u.colorHex} style="stroke" strokeWidth={1.3} />
            ))}
          </Canvas>
        </Pressable>
      ) : (
        <Text
          style={{
            color: inkColor,
            fontFamily: 'UthmanicHafs',
            fontSize,
            lineHeight: Math.round(fontSize * lineMultiplier),
            writingDirection: 'rtl',
            textAlign,
            includeFontPadding: false,
          }}
        >
          {segments.map((seg, idx) => (
            <Text
              key={seg.key}
              onPress={() => onTapHit?.({ surah: seg.surah, ayah: seg.ayah })}
              style={{ backgroundColor: seg.isHighlighted ? highlightColor : seg.themeBgColor ?? undefined }}
            >
              {idx > 0 ? ' ' : ''}
              {seg.text}{' '}
              <Text style={{ color: seg.numberColor ?? ayahNumberColor, fontFamily: 'UthmanicHafs' }}>
                {seg.ayahEndText}
              </Text>
            </Text>
          ))}
        </Text>
      )}
    </View>
  );
});