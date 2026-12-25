import { useFocusEffect } from "expo-router";
import { RefObject, useCallback, useRef, useState } from "react";
import { Keyboard, NativeScrollEvent, NativeSyntheticEvent, Platform, type ScrollViewInstance, TextInput } from "react-native";

/** Space kept below the field, enough to also show the button under it. */
const ROOM_BELOW_FIELD = 96;
/** The screen first shrinks above the keyboard. Measure after that. */
const SETTLE_MS = 120;

/**
 * Android shrinks the screen above the keyboard but does not scroll to the field, so a field near the end stays hidden.
 * iOS does this itself (automaticallyAdjustKeyboardInsets).
 */
export function useKeyboardScroll(scroll: RefObject<ScrollViewInstance | null>) {
  const offset = useRef(0);
  // The part of the scroll area still under the keyboard, on phones that do not shrink the screen.
  const [covered, setCovered] = useState(0);

  // Only the screen in front listens. The ones below it must not move.
  const listen = useCallback(() => {
    if (Platform.OS !== "android") return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const shown = Keyboard.addListener("keyboardDidShow", ({ endCoordinates }) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const field = TextInput.State.currentlyFocusedInput();
        const area = scroll.current;
        if (!field || !area) return;
        area.measureInWindow((_areaX, areaTop, _areaWidth, areaHeight) => {
          const areaBottom = areaTop + areaHeight;
          const visibleBottom = Math.min(areaBottom, endCoordinates.screenY);
          setCovered(areaBottom - visibleBottom);
          field.measureInWindow((_x, top, _width, height) => {
            const hidden = top + height + ROOM_BELOW_FIELD - visibleBottom;
            if (hidden <= 0) return;
            // One more moment, so the extra space above is there to scroll into.
            timer = setTimeout(() => area.scrollTo({ y: offset.current + hidden, animated: true }), SETTLE_MS);
          });
        });
      }, SETTLE_MS);
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      clearTimeout(timer);
      setCovered(0);
    });

    return () => {
      clearTimeout(timer);
      shown.remove();
      hidden.remove();
    };
  }, [scroll]);
  useFocusEffect(listen);

  return {
    covered,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = event.nativeEvent.contentOffset.y;
    },
  };
}
