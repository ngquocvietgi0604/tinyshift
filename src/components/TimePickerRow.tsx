import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RADIUS, SPACE, TYPE, type Palette } from '../theme';
import {
  formatDurationLong,
  formatTime,
  isOvernightShift,
  joinMinutes,
  pad2,
  shiftDurationMinutes,
  splitMinutes,
} from '../utils/time';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const QUICK_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const;

type Props = {
  startMinutes: number;
  endMinutes: number;
  onChangeStart: (minutes: number) => void;
  onChangeEnd: (minutes: number) => void;
  palette: Palette;
};

export function TimePickerRow({
  startMinutes,
  endMinutes,
  onChangeStart,
  onChangeEnd,
  palette,
}: Props) {
  const [active, setActive] = useState<'start' | 'end'>('start');

  const currentVal = active === 'start' ? startMinutes : endMinutes;
  const setCurrentVal = active === 'start' ? onChangeStart : onChangeEnd;
  const { hour, minute } = splitMinutes(currentVal);

  const duration = shiftDurationMinutes(startMinutes, endMinutes);
  const overnight = isOvernightShift(startMinutes, endMinutes);

  const stepMinute = (delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    setCurrentVal(currentVal + delta);
  };

  return (
    <View style={styles.wrap}>
      {/* Start -> End toggle cards */}
      <View style={styles.pairRow}>
        <Pressable
          onPress={() => setActive('start')}
          style={[
            styles.timeCard,
            {
              backgroundColor: active === 'start' ? palette.primarySoft : palette.bg,
              borderColor: active === 'start' ? palette.primary : palette.border,
            },
          ]}
        >
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>Giờ bắt đầu</Text>
          <Text
            style={[
              TYPE.title,
              { color: active === 'start' ? palette.primaryStrong : palette.text },
            ]}
          >
            {formatTime(startMinutes)}
          </Text>
        </Pressable>

        <Feather name="arrow-right" size={18} color={palette.textMuted} />

        <Pressable
          onPress={() => setActive('end')}
          style={[
            styles.timeCard,
            {
              backgroundColor: active === 'end' ? palette.primarySoft : palette.bg,
              borderColor: active === 'end' ? palette.primary : palette.border,
            },
          ]}
        >
          <Text style={[TYPE.caption, { color: palette.textMuted }]}>Giờ kết thúc</Text>
          <Text
            style={[
              TYPE.title,
              { color: active === 'end' ? palette.primaryStrong : palette.text },
            ]}
          >
            {formatTime(endMinutes)}
          </Text>
        </Pressable>
      </View>

      {/* Duration preview pill */}
      <View style={[styles.durationBar, { backgroundColor: palette.surfaceSoft }]}>
        <Feather name="clock" size={14} color={palette.primaryStrong} />
        <Text style={[TYPE.captionStrong, { color: palette.primaryStrong }]}>
          Thời lượng: {formatDurationLong(duration)}
        </Text>
        {overnight && (
          <View style={[styles.overnightBadge, { backgroundColor: palette.accentSoft }]}>
            <Text style={[TYPE.tiny, { color: palette.coin }]}>Qua đêm (+1 ngày)</Text>
          </View>
        )}
      </View>

      {/* Hour selector */}
      <View style={styles.selectorBlock}>
        <View style={styles.selectorHeader}>
          <Text style={[TYPE.captionStrong, { color: palette.text }]}>
            Chọn Giờ ({active === 'start' ? 'Bắt đầu' : 'Kết thúc'})
          </Text>
          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => stepMinute(-60)}
              style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
            >
              <Text style={[TYPE.captionStrong, { color: palette.text }]}>-1g</Text>
            </Pressable>
            <Pressable
              onPress={() => stepMinute(60)}
              style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
            >
              <Text style={[TYPE.captionStrong, { color: palette.text }]}>+1g</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
          {HOURS.map((h) => {
            const selected = h === hour;
            return (
              <Pressable
                key={h}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setCurrentVal(joinMinutes(h, minute));
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? palette.primary : palette.bg,
                    borderColor: selected ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[TYPE.captionStrong, { color: selected ? palette.onPrimary : palette.text }]}>
                  {pad2(h)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Minute selector (5-min quick chips + exact 1-min fine-tune) */}
      <View style={styles.selectorBlock}>
        <View style={styles.selectorHeader}>
          <Text style={[TYPE.captionStrong, { color: palette.text }]}>
            Chọn Phút (hiện tại: {pad2(minute)}p)
          </Text>
          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => stepMinute(-1)}
              style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
            >
              <Text style={[TYPE.captionStrong, { color: palette.text }]}>-1p</Text>
            </Pressable>
            <Pressable
              onPress={() => stepMinute(1)}
              style={[styles.stepBtn, { backgroundColor: palette.surfaceAlt }]}
            >
              <Text style={[TYPE.captionStrong, { color: palette.text }]}>+1p</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.minuteGrid}>
          {QUICK_MINUTES.map((m) => {
            const selected = m === minute;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setCurrentVal(joinMinutes(hour, m));
                }}
                style={[
                  styles.minuteChip,
                  {
                    backgroundColor: selected ? palette.primary : palette.bg,
                    borderColor: selected ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[TYPE.captionStrong, { color: selected ? palette.onPrimary : palette.text }]}>
                  :{pad2(m)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: SPACE.md,
  },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACE.sm,
  },
  timeCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
    alignItems: 'center',
  },
  durationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADIUS.pill,
    paddingVertical: 7,
    paddingHorizontal: SPACE.md,
    flexWrap: 'wrap',
  },
  overnightBadge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  selectorBlock: {
    gap: 6,
  },
  selectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 6,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  chipsScroll: {
    gap: 6,
    paddingVertical: 2,
  },
  chip: {
    width: 40,
    height: 36,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minuteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  minuteChip: {
    width: '15.2%',
    height: 34,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
