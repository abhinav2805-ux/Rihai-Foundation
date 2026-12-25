import { Redirect } from "expo-router";

import { useSession } from "@/context/session";

/** Sends the user to the first screen that matches their session. */
export default function Index() {
  const { session } = useSession();

  if (!session) return <Redirect href="/welcome" />;
  if (session.role === "staff") return <Redirect href="/team/home" />;
  if (session.role && session.role !== "client") {
    // A Seva Sathi home shows approval status, including while the account is still pending.
    if (session.role === "volunteer") return <Redirect href="/home" />;
    return <Redirect href={session.approval === "approved" ? "/home" : "/waiting"} />;
  }
  if (!session.profile) return <Redirect href="/terms" />;
  if (!session.hasPin) return <Redirect href="/set-pin" />;
  return <Redirect href="/home" />;
}
