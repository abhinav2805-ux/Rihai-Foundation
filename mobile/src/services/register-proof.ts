/** Holds the proof of a verified number in memory only, between the code screen and registration. Never saved or logged. */
let proof = "";

export const holdRegisterProof = (value: string) => {
  proof = value;
};

export const peekRegisterProof = () => proof;

export const clearRegisterProof = () => {
  proof = "";
};
