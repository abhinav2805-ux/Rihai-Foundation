import { Feather } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Pressable } from "react-native";

import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import { canListen, listen, type ListenProblem } from "@/services/speech";
import { colors } from "@/theme/colors";

/** A microphone inside a text box. What is said is added after what is already written. */
export function VoiceButton({
  value,
  maxLength,
  onChange,
  onProblem,
}: {
  value: string;
  maxLength?: number;
  onChange: (text: string) => void;
  onProblem: (problem: ListenProblem | null) => void;
}) {
  const t = useT();
  const { language } = useSession();
  const [on, setOn] = useState(false);
  const session = useRef<{ stop: () => void } | null>(null);
  const live = useRef(true);
  const change = useRef(onChange);

  useEffect(() => {
    change.current = onChange;
  }, [onChange]);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      session.current?.stop();
    };
  }, []);

  if (!canListen()) return null;

  async function press() {
    if (on) {
      session.current?.stop();
      return;
    }
    setOn(true);
    onProblem(null);
    const before = value.trim();
    try {
      session.current = await listen(language, {
        text: (text) => live.current && change.current((before ? `${before} ${text}` : text).slice(0, maxLength)),
        end: () => {
          session.current = null;
          if (live.current) setOn(false);
        },
        problem: (problem) => live.current && onProblem(problem),
      });
      if (!live.current) session.current?.stop();
    } catch {
      if (!live.current) return;
      setOn(false);
      onProblem("failed");
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={on ? t.voice.stop : t.voice.start}
      accessibilityState={{ selected: on }}
      onPress={() => void press()}
      className={`-mr-2 ml-1 h-11 w-11 items-center justify-center rounded-full active:opacity-60 ${on ? "bg-danger" : ""}`}
    >
      <Feather name="mic" size={20} color={on ? colors.white : colors.ink} />
    </Pressable>
  );
}
