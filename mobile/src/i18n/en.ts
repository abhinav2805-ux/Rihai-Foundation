/** English text for the sign-in and registration screens. `hi.ts` must have the same keys. */
export const en = {
  common: {
    continue: "Continue",
    tryAgain: "Try again",
    signOut: "Sign out",
    verified: "Verified",
    editNumber: "Edit number",
    loading: "Loading…",
    getStarted: "Get Started",
  },

  errors: {
    network: "No internet connection. Check your connection and try again.",
    wrongPin: "Wrong mobile number or PIN.",
    locked: "Too many wrong attempts. Try again after 15 minutes.",
    suspended: "This account is suspended. Please contact Rihai Foundation.",
    codeWrong: "Wrong or expired code. Check the code or ask for a new one.",
    codeLimit: "Too many codes requested. Please wait a while and try again.",
    codeSendFailed: "Could not send the code. Please try again.",
    rateLimit: "Too many attempts. Please wait a few minutes and try again.",
    pinFormat: (min: number, max: number) => `Your PIN must be ${min} to ${max} digits.`,
    pinWeak: "This PIN is too easy to guess. Avoid repeated digits (0000) and sequences (1234).",
    pinMismatch: "The two PINs do not match.",
    pinExists: "A PIN is already set for this account.",
    signInAgain: "Please sign in again.",
    checkDetails: "Please check your details and try again.",
    generic: "Something went wrong. Please try again.",
    database: "The server cannot reach the database. Please try again.",
  },

  welcome: {
    title: "Justice begins with access.",
    intro: "Connecting people with legal assistance.",
    features: [
      { title: "Seek legal assistance", description: "Submit your concerns and request support." },
      { title: "Arrange a discussion", description: "The foundation can arrange a discussion with an advocate." },
      { title: "Track your case", description: "Stay informed about your case progress." },
    ],
    alreadyRegistered: "Already registered?",
    signIn: "Sign in",
  },

  role: {
    title: "How would you like to continue?",
    subtitle: "Choose how you want to use Rihai Foundation.",
    clientTitle: "Case registration",
    clientDescription: "Request legal support for yourself or a family member.",
    advocateTitle: "I am an advocate",
    advocateDescription: "Join the foundation and help people access legal assistance.",
    internTitle: "I am a law student",
    internDescription: "Register as an intern and review matters assigned to you.",
    helpChoosing: "Need help choosing?",
  },

  phoneField: {
    label: "Mobile number",
    placeholder: "Enter mobile number",
    helper: (length: number) => `Enter your ${length}-digit mobile number.`,
    invalid: "Enter a valid Indian mobile number.",
  },

  phone: {
    title: "Enter your mobile number",
    subtitle: "We'll send you a verification code to securely access your account.",
    sendCode: "Send code",
    notice: "Your mobile number is used for account verification and essential case-related communication.",
    help: "Need help signing in?",
  },

  codeField: {
    label: "Verification code",
    ready: "Ready",
    digitsLeft: (count: number) => `${count} digits left`,
    resendIn: (time: string) => `Resend code in ${time}`,
    resend: "Didn't receive the code? Resend",
    resent: "A new code has been sent.",
  },

  otp: {
    title: "Verify your mobile number",
    subtitle: (length: number) => `Enter the ${length}-digit verification code sent to your mobile number.`,
    verify: "Verify & Continue",
    securityNotice:
      "For your security, never share your verification code with anyone. Rihai Foundation staff will never ask for it.",
    trouble: "Having trouble receiving the code?",
  },

  pinField: {
    show: "Show PIN",
    hide: "Hide PIN",
    helper: (min: number, max: number) => `${min} to ${max} digits. Avoid 0000 or 1234.`,
  },

  signIn: {
    title: "Sign in",
    subtitle: "Enter your mobile number and PIN.",
    pin: "PIN",
    submit: "Sign in",
    forgotPin: "Forgot PIN?",
    noPinYet: "Registered before but never set a PIN? Use Forgot PIN to create one.",
    newHere: "New to Rihai Foundation?",
  },

  forgotPin: {
    title: "Reset your PIN",
    subtitle: "Enter your registered mobile number. We'll send you a verification code.",
    codeSubtitle: (length: number) => `Enter the ${length}-digit code we sent, then choose a new PIN.`,
    sentNotice: "If this number is registered, you will receive a code shortly.",
    newPin: "New PIN",
    confirmPin: "Confirm new PIN",
    submit: "Set new PIN & sign in",
  },

  createPin: {
    title: "Create your PIN",
    subtitle: "Next time, sign in with your mobile number and this PIN. No SMS needed.",
    pin: "PIN",
    confirmPin: "Confirm PIN",
    submit: "Complete Registration",
    notice: "Never share your PIN with anyone. Rihai Foundation staff will never ask for it.",
  },

  setPin: {
    title: "Set your PIN",
    subtitle: "Your account does not have a PIN yet. Set one to sign in next time without an SMS code.",
    submit: "Save PIN",
  },

  terms: {
    subtitle: "Please review our terms before continuing with your registration.",
    agree: "I have read and agree to the Terms & Conditions.",
    accept: "Accept & Continue",
    decline: "Decline & Exit",
  },

  privacy: {
    title: "Your privacy matters.",
    subtitle: "Understand how we handle your information when you use Rihai Foundation.",
    readPolicy: "Read full Privacy Policy →",
    consent: "I have read the Privacy Policy and consent to the necessary processing of my information.",
    whatsapp: "Receive case updates on WhatsApp.",
    whatsappHint: "Optional. You can change this later.",
    agree: "Agree & Continue",
    decline: "Decline & Exit",
  },

  details: {
    title: "Let's get to know you.",
    subtitle: "Complete your basic profile to get started with Rihai Foundation.",
    fullName: "Full name",
    fullNamePlaceholder: "Enter your full name",
    locationNotice: "Your location helps us coordinate legal assistance in your area.",
  },

  intern: {
    title: "Intern registration",
    subtitle: "Tell us where you study and which language you want for training.",
    college: "College",
    collegePlaceholder: "Enter your college",
    course: "Course",
    coursePlaceholder: "For example LLB",
    trainingLanguage: "Training language",
    hindi: "Hindi",
    english: "English",
    pinTitle: "Create your PIN",
    pinSubtitle: "You will sign in with your mobile number and this PIN.",
    submit: "Register",
  },

  waiting: {
    title: "Waiting for approval",
    subtitle: "Your registration is with the team. You can sign in again after it is approved.",
    rejected: "This registration was not approved. Please contact Rihai Foundation.",
    check: "Check approval",
    approvedTitle: "Approved",
    approved: "Your registration is approved.",
  },

  signInRole: {
    label: "Sign in as",
    client: "Case registration",
    advocate: "Advocate",
    volunteer: "Seva Sathi",
    trainee: "Intern",
  },

  member: {
    assignedTitle: "Assigned matters",
    assignedSubtitle: "Matters the team has shared with you.",
    emptyTitle: "No matters yet",
    empty: "Assigned matters will appear here.",
    offered: "Waiting for your answer",
    accepted: "Accepted",
    open: "Open matter",
    accept: "Accept",
    decline: "Decline",
    sendUpdate: "Send an update",
    updateType: "Update type",
    hearing: "Hearing",
    order: "Order / judgment",
    bail: "Bail granted",
    docs: "Documents needed",
    general: "General update",
    closed: "Matter closed",
    hearingDate: "Hearing date",
    note: "Note",
    sent: "The update was sent.",
    reviewTitle: "Written review",
    reviewHint: "Write the review without names or phone numbers.",
    reviewSave: "Submit review",
    reviewSaved: "The review was submitted.",
    reviewNeedsStorage: "A review file cannot be uploaded until private file storage is set up.",
  },

  location: {
    state: "State / Union Territory",
    statePlaceholder: "Select your state",
    district: "District",
    districtPlaceholder: "Select your district",
    selectStateFirst: "Select a state first",
    statesFailed: "Could not load the list of states.",
    districtsFailed: "Could not load the list of districts.",
    noDistricts: "No districts found for this state.",
  },

  whatsappSetting: {
    title: "WhatsApp updates",
    subtitle: "Choose whether the team may send case updates to your WhatsApp.",
    on: "On",
    off: "Off",
    toggle: "Receive case updates on WhatsApp.",
    hint: "In-app updates still appear when this is off.",
    save: "Save",
    saved: "Your WhatsApp setting is saved.",
  },

  logout: {
    title: "Log out?",
    message: "You will need your mobile number and PIN to sign in again.",
    confirm: "Log out",
    cancel: "Cancel",
  },
};

export type Messages = typeof en;
