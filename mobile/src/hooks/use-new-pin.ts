import { useState } from "react";

import { PIN_MIN_LENGTH } from "@/constants/auth";
import { pinProblemText, useT } from "@/i18n";
import { pinProblem } from "@/utils/pin";

/** A new PIN typed twice, checked against the PIN policy before anything is sent. */
export function useNewPin(length?: number) {
  const t = useT();
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const min = length ?? PIN_MIN_LENGTH;

  // Judge the PIN once it is long enough, so the user is not told off while still typing.
  const pinError = pin.length >= min ? pinProblemText(t, pinProblem(pin, length), length) : null;
  const confirmError =
    confirm.length > 0 && confirm.length >= pin.length && confirm !== pin ? t.errors.pinMismatch : null;

  return {
    pin,
    setPin,
    confirm,
    setConfirm,
    pinError,
    confirmError,
    ready: pinProblem(pin, length) === null && confirm === pin,
    clear: () => {
      setPin("");
      setConfirm("");
    },
  };
}
