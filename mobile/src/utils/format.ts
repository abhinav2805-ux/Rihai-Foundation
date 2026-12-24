import { COUNTRY_CODE } from "@/constants/auth";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function maskPhone(phone: string) {
  if (phone.length < 5) return `${COUNTRY_CODE} ${phone}`;
  return `${COUNTRY_CODE} ${phone.slice(0, 2)}••• ••${phone.slice(-3)}`;
}

export function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

export function initials(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatDate(iso: string) {
  const date = new Date(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** Turns YYYY-MM-DD into DD-MM-YYYY for the screen. */
export function formatDayMonthYear(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return "";
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/** Today's date as YYYY-MM-DD in the device's local calendar. */
export function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatTime(iso: string) {
  const date = new Date(iso);
  const hours = date.getHours() % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes} ${date.getHours() < 12 ? "AM" : "PM"}`;
}

/** "Today", "Yesterday" or the date. */
export function dayLabel(iso: string, today = "Today", yesterday = "Yesterday") {
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(iso))) / 86_400_000);
  if (days === 0) return today;
  if (days === 1) return yesterday;
  return formatDate(iso);
}

export function timeAgo(
  iso: string,
  labels: { today: string; justNow: string; minutesAgo: (count: number) => string; hoursAgo: (count: number) => string } = {
    today: "Today",
    justNow: "Just now",
    minutesAgo: (count) => `${count} minute${count === 1 ? "" : "s"} ago`,
    hoursAgo: (count) => `${count} hour${count === 1 ? "" : "s"} ago`,
  }
) {
  if (dayLabel(iso, labels.today) !== labels.today) return formatTime(iso);
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return labels.justNow;
  if (minutes < 60) return labels.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  return labels.hoursAgo(hours);
}
