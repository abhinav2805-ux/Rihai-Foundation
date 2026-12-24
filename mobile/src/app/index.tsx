import { Redirect } from "expo-router";

import { useSession } from "@/context/session";

/** Sends the user to the first screen that matches their session. */
export default function Index() {
  const { session } = useSession();

  if (!session) return <Redirect href="/welcome" />;
  if (session.role && session.role !== "client") {
    return <Redirect href={session.approval === "approved" ? "/home" : "/waiting"} />;
  }
  if (!session.profile) return <Redirect href="/terms" />;
  if (!session.hasPin) return <Redirect href="/set-pin" />;
  return <Redirect href="/home" />;
}
