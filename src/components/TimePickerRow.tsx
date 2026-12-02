import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { FONT, RADIUS, SPACE, TYPE, type Palette } from '../theme';
import {
  formatDurationLong,
  formatTime,
  isOvernightShift,
  joinMinutes,
  pad2,
  shiftDurationMinutes,
  splitMinutes,
} from '../utils/time';
import { Icon as Feather } from './Icon';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ITEM_HEIGHT = 42;
const VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const SIDE_PAD = ITEM_HEIGHT * 2;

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

  return (
    <View style={styles.wrap}>
      {/* Start -> End toggle cards */}
      <View style={styles.pairRow}>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setActive('start');
          }}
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
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setActive('end');
          }}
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

      {/* Live duration pill */}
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

      {/* Cute Dual Swipe Wheel (Hour : Minute) */}
      <View style={[styles.wheelCard, { backgroundColor: palette.bg, borderColor: palette.border }]}>
        <View style={styles.wheelLabelsRow}>
          <Text style={[TYPE.captionStrong, styles.wheelLabel, { color: palette.textMuted }]}>
            Giờ ({active === 'start' ? 'Bắt đầu' : 'Kết thúc'})
          </Text>
          <View style={styles.colonSpacer} />
          <Text style={[TYPE.captionStrong, styles.wheelLabel, { color: palette.textMuted }]}>
            Phút
          </Text>
        </View>

        <View style={styles.wheelStage}>
          {/* Center selection band */}
          <View
            pointerEvents="none"
            style={[
              styles.centerBand,
              {
                backgroundColor: palette.primarySoft,
                borderColor: palette.borderStrong,
              },
            ]}
          />

          <WheelColumn
            items={HOURS}
            value={hour}
            onChange={(h) => setCurrentVal(joinMinutes(h, minute))}
            palette={palette}
          />

          <View pointerEvents="none" style={styles.colonWrap}>
            <Text style={[styles.colonText, { color: palette.primaryStrong }]}>:</Text>
          </View>

          <WheelColumn
            items={MINUTES}
            value={minute}
            onChange={(m) => setCurrentVal(joinMinutes(hour, m))}
            palette={palette}
          />
        </View>

        <Text style={[TYPE.tiny, { color: palette.textMuted, textAlign: 'center' }]}>
          Vuốt lên / xuống để chọn giờ & phút
        </Text>
      </View>
    </View>
  );
}

export type TimeWheelPickerProps = {
  hour: number;
  minute: number;
  onChangeHour: (hour: number) => void;
  onChangeMinute: (minute: number) => void;
  palette: Palette;
  hourLabel?: string;
  minuteLabel?: string;
  hint?: string;
  compact?: boolean;
  cardBg?: string;
};

export function TimeWheelPicker({
  hour,
  minute,
  onChangeHour,
  onChangeMinute,
  palette,
  hourLabel = 'Giờ',
  minuteLabel = 'Phút',
  hint = 'Vuốt lên / xuống để chọn giờ & phút',
  compact = false,
  cardBg,
}: TimeWheelPickerProps) {
  const itemHeight = compact ? 38 : ITEM_HEIGHT;
  const visibleItems = compact ? 3 : VISIBLE_ITEMS;
  const wheelHeight = itemHeight * visibleItems;
  const sidePad = itemHeight * Math.floor(visibleItems / 2);

  return (
    <View style={[styles.wheelCard, { backgroundColor: cardBg ?? palette.bg, borderColor: palette.border }]}>
      <View style={styles.wheelLabelsRow}>
        <Text style={[TYPE.captionStrong, styles.wheelLabel, { color: palette.textMuted }]}>
          {hourLabel}
        </Text>
        <View style={styles.colonSpacer} />
        <Text style={[TYPE.captionStrong, styles.wheelLabel, { color: palette.textMuted }]}>
          {minuteLabel}
        </Text>
      </View>

      <View style={[styles.wheelStage, { height: wheelHeight }]}>
        <View
          pointerEvents="none"
          style={[
            styles.centerBand,
            {
              top: sidePad,
              height: itemHeight,
              backgroundColor: palette.primarySoft,
              borderColor: palette.borderStrong,
            },
          ]}
        />

        <WheelColumn
          items={HOURS}
          value={hour}
          onChange={onChangeHour}
          palette={palette}
          itemHeight={itemHeight}
          wheelHeight={wheelHeight}
          sidePad={sidePad}
        />

        <View pointerEvents="none" style={[styles.colonWrap, { height: wheelHeight }]}>
          <Text style={[styles.colonText, { color: palette.primaryStrong }]}>:</Text>
        </View>

        <WheelColumn
          items={MINUTES}
          value={minute}
          onChange={onChangeMinute}
          palette={palette}
          itemHeight={itemHeight}
          wheelHeight={wheelHeight}
          sidePad={sidePad}
        />
      </View>

      {Boolean(hint) && (
        <Text style={[TYPE.tiny, { color: palette.textMuted, textAlign: 'center' }]}>
          {hint}
        </Text>
      )}
    </View>
  );
}

type WheelProps = {
  items: readonly number[];
  value: number;
  onChange: (next: number) => void;
  palette: Palette;
  itemHeight?: number;
  wheelHeight?: number;
  sidePad?: number;
};

function WheelColumn({
  items,
  value,
  onChange,
  palette,
  itemHeight = ITEM_HEIGHT,
  wheelHeight = WHEEL_HEIGHT,
  sidePad = SIDE_PAD,
}: WheelProps) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const snapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEmitted = useRef(value);
  const ignoreNextSync = useRef(false);

  // Programmatically align wheel when value changes externally (switching start/end or preset tap)
  useEffect(() => {
    if (ignoreNextSync.current && lastEmitted.current === value) {
      ignoreNextSync.current = false;
      return;
    }
    lastEmitted.current = value;
    const targetY = value * itemHeight;
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: targetY, animated: false });
    }, 24);
    return () => clearTimeout(t);
  }, [value, itemHeight]);

  useEffect(() => {
    return () => {
      if (snapTimer.current) clearTimeout(snapTimer.current);
    };
  }, []);

  const commitIndex = (rawY: number, snapBack: boolean) => {
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(rawY / itemHeight)));
    if (idx !== lastEmitted.current) {
      lastEmitted.current = idx;
      ignoreNextSync.current = true;
      Haptics.selectionAsync().catch(() => {});
      onChange(idx);
    }
    if (snapBack) {
      const snappedY = idx * itemHeight;
      if (Math.abs(rawY - snappedY) > 1) {
        scrollRef.current?.scrollTo({ y: snappedY, animated: true });
      }
    }
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.max(0, Math.min(items.length - 1, Math.round(y / itemHeight)));
    if (idx !== lastEmitted.current) {
      lastEmitted.current = idx;
      ignoreNextSync.current = true;
      Haptics.selectionAsync().catch(() => {});
      onChange(idx);
    }

    // On Web (iOS Safari), momentumScrollEnd doesn't fire reliably -> snap gently once scrolling pauses
    if (Platform.OS === 'web') {
      if (snapTimer.current) clearTimeout(snapTimer.current);
      snapTimer.current = setTimeout(() => {
        commitIndex(y, true);
      }, 110);
    }
  };

  const handleTapItem = (idx: number) => {
    lastEmitted.current = idx;
    ignoreNextSync.current = true;
    Haptics.selectionAsync().catch(() => {});
    onChange(idx);
    scrollRef.current?.scrollTo({ y: idx * itemHeight, animated: true });
  };

  const webWheelStyle =
    Platform.OS === 'web'
      ? ({
          overscrollBehavior: 'contain',
          WebkitOverflowScrolling: 'touch',
          scrollSnapType: 'y mandatory',
        } as object)
      : undefined;

  const webItemStyle =
    Platform.OS === 'web'
      ? ({
          scrollSnapAlign: 'center',
        } as object)
      : undefined;

  return (
    <View style={[styles.columnWrap, { height: wheelHeight }]}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        snapToInterval={itemHeight}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onMomentumScrollEnd={(e) => commitIndex(e.nativeEvent.contentOffset.y, false)}
        onScrollEndDrag={(e) => {
          if (Platform.OS !== 'web') {
            commitIndex(e.nativeEvent.contentOffset.y, false);
          }
        }}
        contentContainerStyle={{ paddingVertical: sidePad }}
        style={[styles.wheelScroll, webWheelStyle]}
      >
        {items.map((item) => {
          const dist = Math.abs(item - value);
          const isSelected = dist === 0;
          const opacity = isSelected ? 1 : dist === 1 ? 0.58 : 0.25;
          const fontSize = isSelected ? 24 : dist === 1 ? 17 : 14;

          return (
            <Pressable
              key={item}
              onPress={() => handleTapItem(item)}
              style={[styles.wheelItem, { height: itemHeight }, webItemStyle]}
            >
              <Text
                style={{
                  fontFamily: isSelected ? FONT.extrabold : FONT.semibold,
                  fontSize,
                  color: isSelected ? palette.primaryStrong : palette.text,
                  opacity,
                }}
              >
                {pad2(item)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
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
  wheelCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.2,
    paddingVertical: SPACE.sm,
    paddingHorizontal: SPACE.md,
    gap: 6,
  },
  wheelLabelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wheelLabel: {
    flex: 1,
    textAlign: 'center',
  },
  colonSpacer: {
    width: 24,
  },
  wheelStage: {
    height: WHEEL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  centerBand: {
    position: 'absolute',
    left: 4,
    right: 4,
    top: SIDE_PAD,
    height: ITEM_HEIGHT,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  columnWrap: {
    flex: 1,
    height: WHEEL_HEIGHT,
    overflow: 'hidden',
  },
  wheelScroll: {
    flex: 1,
  },
  wheelContent: {
    paddingVertical: SIDE_PAD,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colonWrap: {
    width: 24,
    height: WHEEL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colonText: {
    fontFamily: FONT.extrabold,
    fontSize: 24,
    marginTop: -2,
  },
});
