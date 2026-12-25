/** An ID may be marked correct only after an image has loaded or a PDF has been opened. */
export function idFileSeen(fileType: string | null | undefined, imageLoaded: boolean, pdfOpened: boolean) {
  if (!fileType) return false;
  if (fileType.startsWith("image/")) return imageLoaded;
  if (fileType === "application/pdf") return pdfOpened;
  return false;
}
