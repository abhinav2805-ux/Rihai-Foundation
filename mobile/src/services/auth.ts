import { APP_ROLE, DEFAULT_RESEND_SECONDS } from "@/constants/auth";
import { apiRequest } from "@/services/api";
import { appendFiles } from "@/services/files";
import type { AccountState, AdvocateDetails, InternDetails, Role, SathiDetails, Session } from "@/types";

type OtpPurpose = "login" | "register" | "reset_pin";
type ServerAccount = Omit<AccountState, "agreed">;
type SignedIn = ServerAccount & {
  token: string;
  user?: {
    role: Session["role"];
    approval: Session["approval"];
    name?: string;
    state?: string | null;
    district?: string | null;
  } | null;
};

function profileFromUser(user: SignedIn["user"]): Session["profile"] {
  if (!user?.name) return null;
  return { fullName: user.name, state: user.state ?? "", district: user.district ?? "" };
}

/** Keeps only what the app stores. */
function toSession({ token, phone, profile, hasPin, role, approval, user }: SignedIn): Session {
  return {
    token,
    phone,
    profile: profile ?? profileFromUser(user),
    hasPin,
    role: role ?? user?.role ?? null,
    approval: approval ?? user?.approval ?? null,
  };
}

/**
 * Returns how many seconds to wait before another code may be asked for. For a sign-up the server looks for an account
 * first and answers `exists` or `other_role` without sending an SMS.
 */
export async function sendOtp(phone: string, purpose: OtpPurpose, role: Role): Promise<number> {
  const result = await apiRequest<{ resendAfterSeconds?: number }>("/auth/otp/send", {
    method: "POST",
    body: { phone, purpose, role },
  });
  return result.resendAfterSeconds ?? DEFAULT_RESEND_SECONDS;
}

/** Signs in by SMS code. `profile` is null for numbers that have not registered. */
export async function verifyOtp(phone: string, code: string): Promise<Session> {
  return toSession(await apiRequest<SignedIn>("/auth/otp/verify", { method: "POST", body: { phone, code } }));
}

/** Checks a code straight away. Returns the proof to send with the registration form or the new PIN. */
export async function verifyForProof(phone: string, code: string, purpose: "register" | "reset_pin"): Promise<string> {
  const { proof } = await apiRequest<{ proof: string }>("/auth/otp/verify", {
    method: "POST",
    body: { phone, code, purpose },
  });
  return proof;
}

export async function signInWithPin(phone: string, pin: string, role: Session["role"] = APP_ROLE): Promise<Session> {
  return toSession(
    await apiRequest<SignedIn>("/auth/login", { method: "POST", body: { role: role ?? APP_ROLE, phone, pin } })
  );
}

/** Forgot PIN. Signs out other devices and returns a new session. */
export async function resetPin(
  phone: string,
  proof: string,
  pin: string,
  role: Session["role"] = APP_ROLE
): Promise<Session> {
  return toSession(
    await apiRequest<SignedIn>("/auth/pin/reset", {
      method: "POST",
      body: { role: role ?? APP_ROLE, phone, otpProof: proof, pin },
    })
  );
}

/** Sets the first PIN of a signed-in member who has none. */
export async function setPin(pin: string): Promise<void> {
  await apiRequest("/auth/pin", { method: "POST", body: { pin } });
}

export async function getAccountState(): Promise<AccountState> {
  const data = await apiRequest<
    ServerAccount & {
      user?: {
        agreed?: boolean;
        role: Session["role"];
        approval: Session["approval"];
        name?: string;
        state?: string | null;
        district?: string | null;
      } | null;
    }
  >("/auth/me");
  return {
    phone: data.phone,
    profile: data.profile ?? profileFromUser(data.user),
    hasPin: data.hasPin,
    role: data.role ?? data.user?.role ?? null,
    approval: data.approval ?? data.user?.approval ?? null,
    agreed: data.user?.agreed ?? true,
  };
}

/** Intern registration. The proof of the verified number is sent only in this request. */
export async function registerIntern(
  phone: string,
  proof: string,
  pin: string,
  details: InternDetails
): Promise<Session> {
  return toSession(
    await apiRequest<SignedIn>("/auth/register", {
      method: "POST",
      body: {
        role: "trainee",
        name: details.fullName,
        phone,
        state: details.state,
        district: details.district,
        college: details.college,
        course: details.course,
        trainingLanguage: details.trainingLanguage,
        agree: details.agree,
        pin,
        otpProof: proof,
        source: "mobile_app",
      },
    })
  );
}

/** Advocate registration. The Bar Council ID is sent as a real file; the server stores it. */
export async function registerAdvocate(
  phone: string,
  proof: string,
  pin: string,
  details: AdvocateDetails
): Promise<Session> {
  const form = new FormData();
  form.append("role", "advocate");
  form.append("name", details.fullName);
  form.append("phone", phone);
  form.append("state", details.state);
  form.append("district", details.district);
  form.append("barState", details.barState);
  form.append("enrollment", details.enrollment);
  form.append("agree", "true");
  form.append("pin", pin);
  form.append("otpProof", proof);
  form.append("source", "mobile_app");
  if (details.idCard) await appendFiles(form, "idCard", [details.idCard]);
  return toSession(await apiRequest<SignedIn>("/auth/register", { method: "POST", body: form }));
}

/** Seva Sathi registration. The Aadhaar or licence file is sent as a real upload. */
export async function registerSathi(
  phone: string,
  proof: string,
  pin: string,
  details: SathiDetails
): Promise<Session> {
  const form = new FormData();
  form.append("role", "volunteer");
  form.append("name", details.fullName);
  form.append("phone", phone);
  form.append("lat", String(details.place.lat));
  form.append("lng", String(details.place.lng));
  form.append("state", details.place.state);
  form.append("districtNames", details.place.districtNames.join(";"));
  form.append("trainingLanguage", details.trainingLanguage);
  form.append("idKind", details.idKind);
  form.append("agree", "true");
  form.append("pin", pin);
  form.append("otpProof", proof);
  form.append("source", "mobile_app");
  await appendFiles(form, "idCard", [details.idCard]);
  return toSession(await apiRequest<SignedIn>("/auth/register", { method: "POST", body: form }));
}

/** Ends the session on the server so the token can no longer be used. */
export async function endSession(): Promise<void> {
  await apiRequest("/auth/logout", { method: "POST" });
}
