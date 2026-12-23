import { env } from "../config/env";
import { AppError, unavailable } from "../utils/errors";

/** 2Factor OTP. The provider creates and checks the code; this server only keeps the session id. */
async function call(path: string): Promise<{ Status?: string; Details?: string }> {
  if (!env.sms.apiKey) throw unavailable("otp_off", "OTP is not set up: add TWOFACTOR_API_KEY to backend/.env");
  try {
    const res = await fetch(`${env.sms.baseUrl}/API/V1/${encodeURIComponent(env.sms.apiKey)}/${path}`, {
      signal: AbortSignal.timeout(10_000),
    });
    return (await res.json()) as { Status?: string; Details?: string };
  } catch {
    // The URL holds the API key, so the underlying error is deliberately not logged.
    throw new AppError(502, "otp_fail", "Could not reach the OTP service. Please try again.");
  }
}

export async function sendOtpSms(phone: string, voice: boolean): Promise<string> {
  const template = !voice && env.sms.template ? `/${encodeURIComponent(env.sms.template)}` : "";
  const data = await call(`${voice ? "VOICE" : "SMS"}/+91${phone}/AUTOGEN${template}`);
  if (data.Status !== "Success" || !data.Details) {
    console.error("OTP provider refused to send:", data.Details);
    throw new AppError(502, "otp_fail", "Could not send the code. Please try again.");
  }
  return data.Details;
}

export async function checkOtpCode(providerSession: string, code: string): Promise<boolean> {
  const data = await call(`SMS/VERIFY/${encodeURIComponent(providerSession)}/${encodeURIComponent(code)}`);
  return data.Status === "Success" && data.Details === "OTP Matched";
}
