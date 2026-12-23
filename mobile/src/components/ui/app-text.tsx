import { Text, TextProps } from "react-native";

// Size, weight and colour are props because conflicting Tailwind classes do not
// override each other by order. Use className for spacing and alignment only.

const sizes = {
  display: "text-[28px] leading-9 tracking-tight",
  title: "text-2xl leading-8 tracking-tight",
  heading: "text-lg leading-7",
  body: "text-base leading-6",
  small: "text-sm leading-5",
  caption: "text-xs leading-4",
  micro: "text-[11px] leading-4",
};

const weights = {
  regular: "font-inter",
  medium: "font-inter-medium",
  semibold: "font-inter-semibold",
  bold: "font-inter-bold",
};

const tones = {
  default: "text-foreground",
  ink: "text-ink",
  secondary: "text-secondary",
  muted: "text-muted",
  inverse: "text-white",
  inverseMuted: "text-disabled",
  danger: "text-danger",
};

const defaultWeight: Record<keyof typeof sizes, keyof typeof weights> = {
  display: "bold",
  title: "bold",
  heading: "semibold",
  body: "regular",
  small: "regular",
  caption: "regular",
  micro: "medium",
};

export type AppTextProps = TextProps & {
  size?: keyof typeof sizes;
  weight?: keyof typeof weights;
  tone?: keyof typeof tones;
  underline?: boolean;
};

export function AppText({
  size = "body",
  weight,
  tone = "default",
  underline,
  className = "",
  ...props
}: AppTextProps) {
  return (
    <Text
      className={`${sizes[size]} ${weights[weight ?? defaultWeight[size]]} ${tones[tone]} ${
        underline ? "underline" : ""
      } ${className}`}
      {...props}
    />
  );
}
