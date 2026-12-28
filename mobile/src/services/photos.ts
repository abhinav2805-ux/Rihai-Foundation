import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Platform } from "react-native";

import type { Attachment } from "@/types";

/** Large enough to read a paper, small enough for the 5 MB limit and a slow connection. */
const LONGEST_SIDE = 2000;
const QUALITY = 0.75;

type Shot = { uri: string; width: number; height: number };

/** Turns a camera picture into a file that can be uploaded like a chosen one. */
export async function photoFile(shot: Shot, longestSide = LONGEST_SIDE): Promise<Attachment> {
  const work = ImageManipulator.manipulate(shot.uri);
  if (Math.max(shot.width, shot.height) > longestSide) {
    work.resize(shot.width >= shot.height ? { width: longestSide } : { height: longestSide });
  }
  const saved = await (await work.renderAsync()).saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });
  const name = `photo-${Date.now()}.jpg`;
  const mimeType = "image/jpeg";
  if (Platform.OS === "web") {
    const blob = await (await fetch(saved.uri)).blob();
    const file = new globalThis.File([blob], name, { type: mimeType });
    return { uri: saved.uri, name, mimeType, size: file.size, file };
  }
  return { uri: saved.uri, name, mimeType, size: new File(saved.uri).size };
}
