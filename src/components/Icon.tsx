import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

export type IconName =
  | 'arrow-down-left'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'bell'
  | 'bell-off'
  | 'check'
  | 'check-circle'
  | 'chevron-left'
  | 'chevron-right'
  | 'circle'
  | 'clock'
  | 'credit-card'
  | 'download'
  | 'edit-2'
  | 'file-text'
  | 'grid'
  | 'image'
  | 'plus'
  | 'plus-circle'
  | 'send'
  | 'settings'
  | 'share'
  | 'share-2'
  | 'sliders'
  | 'trash-2'
  | 'trending-down'
  | 'trending-up'
  | 'upload'
  | 'x';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
};

/**
 * Pure SVG Feather-style icons using react-native-svg.
 * Renders crisply on iOS, Android, Expo Go, and Safari Web without external icon fonts.
 */
export function Icon({ name, size = 18, color = '#2D262B' }: Props) {
  const common = {
    fill: 'none',
    stroke: color,
    strokeWidth: 2.1,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'chevron-left' && <Polyline points="15 18 9 12 15 6" {...common} />}
      {name === 'chevron-right' && <Polyline points="9 18 15 12 9 6" {...common} />}
      {name === 'plus' && (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" {...common} />
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
        </>
      )}
      {name === 'plus-circle' && (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Line x1="12" y1="8" x2="12" y2="16" {...common} />
          <Line x1="8" y1="12" x2="16" y2="12" {...common} />
        </>
      )}
      {name === 'x' && (
        <>
          <Line x1="18" y1="6" x2="6" y2="18" {...common} />
          <Line x1="6" y1="6" x2="18" y2="18" {...common} />
        </>
      )}
      {name === 'check' && <Polyline points="20 6 9 17 4 12" {...common} />}
      {name === 'check-circle' && (
        <>
          <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" {...common} />
          <Polyline points="22 4 12 14.01 9 11.01" {...common} />
        </>
      )}
      {name === 'circle' && <Circle cx="12" cy="12" r="10" {...common} />}
      {name === 'clock' && (
        <>
          <Circle cx="12" cy="12" r="10" {...common} />
          <Polyline points="12 6 12 12 16 14" {...common} />
        </>
      )}
      {name === 'arrow-right' && (
        <>
          <Line x1="5" y1="12" x2="19" y2="12" {...common} />
          <Polyline points="12 5 19 12 12 19" {...common} />
        </>
      )}
      {name === 'arrow-down-left' && (
        <>
          <Line x1="17" y1="7" x2="7" y2="17" {...common} />
          <Polyline points="17 17 7 17 7 7" {...common} />
        </>
      )}
      {name === 'arrow-up-right' && (
        <>
          <Line x1="7" y1="17" x2="17" y2="7" {...common} />
          <Polyline points="7 7 17 7 17 17" {...common} />
        </>
      )}
      {name === 'credit-card' && (
        <>
          <Rect x="1" y="4" width="22" height="16" rx="2" ry="2" {...common} />
          <Line x1="1" y1="10" x2="23" y2="10" {...common} />
        </>
      )}
      {name === 'settings' && (
        <>
          <Circle cx="12" cy="12" r="3" {...common} />
          <Path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
            {...common}
          />
        </>
      )}
      {name === 'share' && (
        <>
          <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" {...common} />
          <Polyline points="16 6 12 2 8 6" {...common} />
          <Line x1="12" y1="2" x2="12" y2="15" {...common} />
        </>
      )}
      {name === 'share-2' && (
        <>
          <Circle cx="18" cy="5" r="3" {...common} />
          <Circle cx="6" cy="12" r="3" {...common} />
          <Circle cx="18" cy="19" r="3" {...common} />
          <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" {...common} />
          <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" {...common} />
        </>
      )}
      {name === 'download' && (
        <>
          <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" {...common} />
          <Polyline points="7 10 12 15 17 10" {...common} />
          <Line x1="12" y1="15" x2="12" y2="3" {...common} />
        </>
      )}
      {name === 'upload' && (
        <>
          <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" {...common} />
          <Polyline points="17 8 12 3 7 8" {...common} />
          <Line x1="12" y1="3" x2="12" y2="15" {...common} />
        </>
      )}
      {name === 'trash-2' && (
        <>
          <Polyline points="3 6 5 6 21 6" {...common} />
          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" {...common} />
          <Line x1="10" y1="11" x2="10" y2="17" {...common} />
          <Line x1="14" y1="11" x2="14" y2="17" {...common} />
        </>
      )}
      {name === 'edit-2' && (
        <Path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" {...common} />
      )}
      {name === 'sliders' && (
        <>
          <Line x1="4" y1="21" x2="4" y2="14" {...common} />
          <Line x1="4" y1="10" x2="4" y2="3" {...common} />
          <Line x1="12" y1="21" x2="12" y2="12" {...common} />
          <Line x1="12" y1="8" x2="12" y2="3" {...common} />
          <Line x1="20" y1="21" x2="20" y2="16" {...common} />
          <Line x1="20" y1="12" x2="20" y2="3" {...common} />
          <Line x1="1" y1="14" x2="7" y2="14" {...common} />
          <Line x1="9" y1="8" x2="15" y2="8" {...common} />
          <Line x1="17" y1="16" x2="23" y2="16" {...common} />
        </>
      )}
      {name === 'trending-up' && (
        <>
          <Polyline points="23 6 13.5 15.5 8.5 10.5 1 18" {...common} />
          <Polyline points="17 6 23 6 23 12" {...common} />
        </>
      )}
      {name === 'trending-down' && (
        <>
          <Polyline points="23 18 13.5 8.5 8.5 13.5 1 6" {...common} />
          <Polyline points="17 18 23 18 23 12" {...common} />
        </>
      )}
      {name === 'image' && (
        <>
          <Rect x="3" y="3" width="18" height="18" rx="2" ry="2" {...common} />
          <Circle cx="8.5" cy="8.5" r="1.5" {...common} />
          <Polyline points="21 15 16 10 5 21" {...common} />
        </>
      )}
      {name === 'file-text' && (
        <>
          <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...common} />
          <Polyline points="14 2 14 8 20 8" {...common} />
          <Line x1="16" y1="13" x2="8" y2="13" {...common} />
          <Line x1="16" y1="17" x2="8" y2="17" {...common} />
        </>
      )}
      {name === 'bell' && (
        <>
          <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" {...common} />
          <Path d="M13.73 21a2 2 0 0 1-3.46 0" {...common} />
        </>
      )}
      {name === 'bell-off' && (
        <>
          <Path d="M13.73 21a2 2 0 0 1-3.46 0" {...common} />
          <Path d="M18.63 13A17.89 17.89 0 0 1 18 8" {...common} />
          <Path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" {...common} />
          <Path d="M18 8a6 6 0 0 0-9.33-5" {...common} />
          <Line x1="1" y1="1" x2="23" y2="23" {...common} />
        </>
      )}
      {name === 'send' && (
        <>
          <Line x1="22" y1="2" x2="11" y2="13" {...common} />
          <Path d="M22 2l-7 20-4-9-9-4 20-7z" {...common} />
        </>
      )}
      {name === 'grid' && (
        <>
          <Rect x="3" y="3" width="7" height="7" {...common} />
          <Rect x="14" y="3" width="7" height="7" {...common} />
          <Rect x="14" y="14" width="7" height="7" {...common} />
          <Rect x="3" y="14" width="7" height="7" {...common} />
        </>
      )}
    </Svg>
  );
}
