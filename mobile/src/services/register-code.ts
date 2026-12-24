/** Holds the SMS code in memory only, between the code screen and intern registration. Never saved or logged. */
let code = "";

export const holdRegisterCode = (value: string) => {
  code = value;
};

export const peekRegisterCode = () => code;

export const clearRegisterCode = () => {
  code = "";
};
