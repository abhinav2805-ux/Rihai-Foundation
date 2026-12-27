import * as Print from "expo-print";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import { showFile } from "@/services/files";

/** Points on paper: 72 to an inch. */
const A4 = { width: 595, height: 842 };

/**
 * Saves pictures (data addresses made by the app) as one PDF and opens it, so it can be kept, printed or sent.
 * The browser build downloads the pictures instead.
 */
export async function savePicturesAsPdf(pictures: string[], name: string, options: { landscape?: boolean; widthMm: number }) {
  if (Platform.OS === "web") {
    pictures.forEach((picture, at) => {
      const link = document.createElement("a");
      link.href = picture;
      link.download = pictures.length > 1 ? `${name}-${at + 1}.png` : `${name}.png`;
      link.click();
    });
    return;
  }
  const { landscape, widthMm } = options;
  const html = `<html><head><style>@page{margin:0}body{margin:0;display:flex;gap:8mm;justify-content:center;align-items:center;height:100vh}
img{width:${widthMm}mm}</style></head><body>${pictures.map((picture) => `<img src="${picture}">`).join("")}</body></html>`;
  const printed = await Print.printToFileAsync({
    html,
    width: landscape ? A4.height : A4.width,
    height: landscape ? A4.width : A4.height,
  });
  const target = new File(Paths.cache, `${name}.pdf`);
  if (target.exists) target.delete();
  await new File(printed.uri).copy(target);
  await showFile(target.uri, `${name}.pdf`, "application/pdf");
}
