import { Redirect } from "expo-router";

/** The tab bar opens /new-case directly; this only covers direct links. */
export default function NewCaseTab() {
  return <Redirect href="/new-case" />;
}
