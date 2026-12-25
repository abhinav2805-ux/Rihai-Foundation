import { env } from "../config/env";
import { AppError, badRequest, unavailable } from "../utils/errors";

/**
 * The OTP provider creates, sends and checks the code. This server only keeps the provider's session id.
 * URLs hold keys and codes, so neither URLs nor the underlying network errors are ever logged.
 */
type Provider = {
  send(phone: string, voice: boolean): Promise<string>;
  /** False means a wrong or expired code. A provider failure throws, so it never costs the user an attempt. */
  check(session: string, code: string): Promise<boolean>;
};

const TIMEOUT_MS = 10_000;
const unreachable = () => new AppError(502, "otp_fail", "Could not reach the OTP service. Please try again.");
const refused = (action: string, detail: unknown) => {
  console.error(`OTP provider refused to ${action}:`, detail ?? "no reason given");
  return new AppError(502, "otp_fail", "The OTP service had a problem. Please try again.");
};

async function request(url: string, init: RequestInit = {}): Promise<{ status: number; body: any }> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    return { status: res.status, body: await res.json().catch(() => null) };
  } catch {
    throw unreachable();
  }
}

// ---------- Message Central (VerifyNow) ----------

const mc = env.sms.messageCentral;
let mcToken: string | null = null;

async function mcAuthToken(): Promise<string> {
  // A token copied from the console is used first. With a password the server renews tokens by itself.
  mcToken ??= mc.authToken ?? null;
  if (mcToken) return mcToken;
  if (!mc.password) throw refused("sign in", "MESSAGECENTRAL_AUTH_TOKEN has expired and no password is set");
  const params = new URLSearchParams({
    customerId: mc.customerId ?? "",
    key: Buffer.from(mc.password, "utf8").toString("base64"),
    scope: "NEW",
    country: "91",
  });
  if (mc.email) params.set("email", mc.email);
  const { status, body } = await request(`${mc.baseUrl}/auth/v1/authentication/token?${params}`, {
    headers: { accept: "*/*" },
  });
  const token = body?.token ?? body?.data?.authToken;
  if (typeof token !== "string" || !token) throw refused("sign in", `HTTP ${status}`);
  mcToken = token;
  return token;
}

async function mcCall(method: "GET" | "POST", path: string, params: Record<string, string>) {
  const send = async () =>
    request(`${mc.baseUrl}/verification/v3/${path}?${new URLSearchParams(params)}`, {
      method,
      headers: { authToken: await mcAuthToken() },
    });
  let result = await send();
  if (result.status === 401 && mc.password) {
    mcToken = null;
    // The expired console token must not be picked up again.
    mc.authToken = undefined;
    result = await send();
  }
  const { status, body } = result;
  const code = Number(body?.data?.responseCode ?? body?.responseCode ?? status);
  return { code, data: body?.data };
}

const messageCentral: Provider = {
  async send(phone, voice) {
    if (voice) throw badRequest("otp_off", "Voice codes are not available. Please use SMS.");
    const { code, data } = await mcCall("POST", "send", {
      customerId: mc.customerId ?? "",
      countryCode: "91",
      flowType: "SMS",
      mobileNumber: phone,
      otpLength: "6",
    });
    if (code === 506 || code === 800)
      throw new AppError(429, "otp_limit", "A code was sent just now. Please wait a little before asking again.");
    if (code !== 200 || !data?.verificationId) throw refused("send", `code ${code}`);
    return String(data.verificationId);
  },
  async check(session, otp) {
    const { code, data } = await mcCall("GET", "validateOtp", {
      customerId: mc.customerId ?? "",
      verificationId: session,
      code: otp,
    });
    if (code === 200 && data?.verificationStatus === "VERIFICATION_COMPLETED") return true;
    // 700 failed, 702 wrong code, 703 already used, 705 expired
    if ([700, 702, 703, 705].includes(code)) return false;
    throw refused("check", `code ${code}`);
  },
};

// ---------- 2Factor ----------

async function twoFactorCall(path: string): Promise<{ Status?: string; Details?: string }> {
  const { baseUrl, apiKey } = env.sms.twoFactor;
  const { body } = await request(`${baseUrl}/API/V1/${encodeURIComponent(apiKey ?? "")}/${path}`);
  if (!body) throw unreachable();
  return body;
}

const twoFactor: Provider = {
  async send(phone, voice) {
    const { template } = env.sms.twoFactor;
    const suffix = !voice && template ? `/${encodeURIComponent(template)}` : "";
    const data = await twoFactorCall(`${voice ? "VOICE" : "SMS"}/+91${phone}/AUTOGEN${suffix}`);
    if (data.Status !== "Success" || !data.Details) throw refused("send", data.Details);
    return data.Details;
  },
  async check(session, code) {
    const data = await twoFactorCall(`SMS/VERIFY/${encodeURIComponent(session)}/${encodeURIComponent(code)}`);
    return data.Status === "Success" && data.Details === "OTP Matched";
  },
};

function provider(): Provider {
  if (!env.sms.ready) throw unavailable("otp_off", `OTP is not set up: ${env.sms.setupHint}`);
  return env.sms.provider === "messagecentral" ? messageCentral : twoFactor;
}

export const sendOtpSms = (phone: string, voice: boolean) => provider().send(phone, voice);
export const checkOtpCode = (session: string, code: string) => provider().check(session, code);
