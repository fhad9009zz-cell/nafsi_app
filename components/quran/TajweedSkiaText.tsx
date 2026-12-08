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
import {
  Platform,
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import {
  getTajweedRuleColor,
  getTajweedRuleMeta,
} from '@/data/tajweedGlossary';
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
  return useFonts({
    UthmanicHafs: [require('@/assets/fonts/UthmanicHafs.ttf')],
  });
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
    {
      textAlign: align,
      textDirection: TextDirection.RTL,
    },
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

function appendRectWithMargin(
  builder: SkPathBuilder,
  rect: SkRect,
  padY: number
): void {
  const y = Math.max(0, rect.y - padY);
  const h = rect.height + padY * 2;
  builder.addRect(Skia.XYWHRect(rect.x, y, rect.width, h));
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

  const compiled = useMemo(() => {
    const segPositions: {
      seg: SkiaAyahSegment;
      start: number;
      end: number;
      numStart: number;
      numEnd: number;
    }[] = [];
    const shiftedSpans: {
      span: TajweedSpan;
      seg: SkiaAyahSegment;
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
        seg,
        start: segStart,
        end: numEnd,
        numStart,
        numEnd,
      });

      if (tajweedEnabled) {
        const localSpans = analyzeTajweedUthmani(seg.text);
        for (const sp of localSpans) {
          const meta = getTajweedRuleMeta(sp.rule);
          shiftedSpans.push({
            span: {
              start: segStart + sp.start,
              end: segStart + sp.end,
              rule: sp.rule,
              wordText: sp.wordText,
            },
            seg,
            color: getTajweedRuleColor(sp.rule, paletteId, isNight),
            underlineStyle: meta.underlineStyle,
          });
        }
      }
    }

    return { fullText, segPositions, shiftedSpans };
  }, [isNight, paletteId, segments, tajweedEnabled]);

  const skiaScene = useMemo(() => {
    if (
      Platform.OS === 'web' ||
      !fontMgr ||
      measuredWidth <= 10 ||
      !compiled.fullText
    ) {
      return null;
    }

    const align = toSkiaAlign(textAlign);
    const basePara = buildSingleParagraph(
      compiled.fullText,
      inkColor,
      fontSize,
      lineMultiplier,
      align,
      fontMgr,
      measuredWidth
    );

    const height = Math.max(24, Math.ceil(basePara.getHeight()) + 6);

    const highlightBuilder = Skia.PathBuilder.Make();
    let hasHighlight = false;
    for (const pos of compiled.segPositions) {
      if (pos.seg.isHighlighted) {
        const rects = basePara.getRectsForRange(pos.start, pos.end);
        for (const r of rects) {
          appendRectWithMargin(highlightBuilder, r, 2);
          hasHighlight = true;
        }
      }
    }

    const colorClipMap = new Map<string, SkPathBuilder>();
    const underlineMap = new Map<string, SkPathBuilder>();

    const ensureColorBuilder = (col: string): SkPathBuilder => {
      let b = colorClipMap.get(col);
      if (!b) {
        b = Skia.PathBuilder.Make();
        colorClipMap.set(col, b);
      }
      return b;
    };

    for (const pos of compiled.segPositions) {
      const numCol = pos.seg.numberColor ?? ayahNumberColor;
      const rects = basePara.getRectsForRange(pos.numStart, pos.numEnd);
      const numBuilder = ensureColorBuilder(numCol);
      for (const r of rects) {
        appendRectWithMargin(numBuilder, r, 6);
      }
    }

    for (const item of compiled.shiftedSpans) {
      const rects = basePara.getRectsForRange(item.span.start, item.span.end);
      const colBuilder = ensureColorBuilder(item.color);
      for (const r of rects) {
        appendRectWithMargin(colBuilder, r, 8);
        if (showUnderlines && item.underlineStyle !== 'none') {
          let uBuilder = underlineMap.get(item.color);
          if (!uBuilder) {
            uBuilder = Skia.PathBuilder.Make();
            underlineMap.set(item.color, uBuilder);
          }
          appendUnderlineForRect(uBuilder, r, item.underlineStyle);
        }
      }
    }

    const colorLayers = Array.from(colorClipMap.entries()).map(
      ([colorHex, clipBuilder]) => {
        const clipPath: SkPath = clipBuilder.detach();
        return {
          colorHex,
          clipPath,
          para: buildSingleParagraph(
            compiled.fullText,
            colorHex,
            fontSize,
            lineMultiplier,
            align,
            fontMgr,
            measuredWidth
          ),
        };
      }
    );

    const underlineLayers = Array.from(underlineMap.entries()).map(
      ([colorHex, uBuilder]) => ({
        colorHex,
        path: uBuilder.detach(),
      })
    );

    return {
      basePara,
      height,
      highlightPath: hasHighlight ? highlightBuilder.detach() : null,
      colorLayers,
      underlineLayers,
    };
  }, [
    ayahNumberColor,
    compiled,
    fontMgr,
    fontSize,
    inkColor,
    lineMultiplier,
    measuredWidth,
    showUnderlines,
    textAlign,
  ]);

  const handleCanvasPress = (e: GestureResponderEvent) => {
    if (!onTapHit) return;
    if (!skiaScene) {
      const first = segments[0];
      if (first) onTapHit({ surah: first.surah, ayah: first.ayah });
      return;
    }

    const { locationX, locationY } = e.nativeEvent;
    const idx = skiaScene.basePara.getGlyphPositionAtCoordinate(
      locationX,
      locationY
    );

    if (tajweedEnabled) {
      const matchedSpan = compiled.shiftedSpans.find(
        (s) => idx >= s.span.start - 1 && idx <= s.span.end + 1
      );
      if (matchedSpan) {
        onTapHit({
          surah: matchedSpan.seg.surah,
          ayah: matchedSpan.seg.ayah,
          span: matchedSpan.span,
        });
        return;
      }
    }

    const matchedSeg =
      compiled.segPositions.find((p) => idx >= p.start && idx <= p.end) ??
      compiled.segPositions[0];
    if (matchedSeg) {
      onTapHit({
        surah: matchedSeg.seg.surah,
        ayah: matchedSeg.seg.ayah,
      });
    }
  };

  return (
    <View
      onLayout={(e) => {
        const w = Math.floor(e.nativeEvent.layout.width);
        if (w > 10 && Math.abs(w - measuredWidth) >= 2) {
          setMeasuredWidth(w);
        }
      }}
      className="w-full"
    >
      {skiaScene ? (
        <Pressable onPress={handleCanvasPress}>
          <Canvas style={{ width: measuredWidth, height: skiaScene.height }}>
            {skiaScene.highlightPath ? (
              <Path path={skiaScene.highlightPath} color={highlightColor} />
            ) : null}

            <Paragraph
              paragraph={skiaScene.basePara}
              x={0}
              y={0}
              width={measuredWidth}
            />

            {skiaScene.colorLayers.map((layer) => (
              <Group key={layer.colorHex} clip={layer.clipPath}>
                <Paragraph
                  paragraph={layer.para}
                  x={0}
                  y={0}
                  width={measuredWidth}
                />
              </Group>
            ))}

            {skiaScene.underlineLayers.map((u) => (
              <Path
                key={`u-${u.colorHex}`}
                path={u.path}
                color={u.colorHex}
                style="stroke"
                strokeWidth={1.3}
              />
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
          }}
        >
          {segments.map((seg, idx) => (
            <Text
              key={seg.key}
              onPress={() =>
                onTapHit?.({ surah: seg.surah, ayah: seg.ayah })
              }
              style={{
                backgroundColor: seg.isHighlighted
                  ? highlightColor
                  : undefined,
              }}
            >
              {idx > 0 ? ' ' : ''}
              {seg.text}{' '}
              <Text
                style={{
                  color: seg.numberColor ?? ayahNumberColor,
                  fontFamily: 'UthmanicHafs',
                }}
              >
                {seg.ayahEndText}
              </Text>
            </Text>
          ))}
        </Text>
      )}
    </View>
  );
});
