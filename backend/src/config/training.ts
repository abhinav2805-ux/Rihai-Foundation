/** The training plan. Change a number here to change it everywhere. */
export type TrainingRole = "volunteer" | "trainee";

export const LANGUAGES = ["hi", "en", "ur", "pa", "gu", "mr", "mai", "bho", "raj", "bgc", "hne", "gbm"] as const;
export type LanguageCode = (typeof LANGUAGES)[number];

export type Course = {
  /** One video a day. */
  days: number;
  /** A test comes after each of these days. The last one completes the training. */
  tests: readonly number[];
  /** True: the test opens the day after its video, so 20 days of video mean a test on day 21. */
  testNextDay: boolean;
};

export const COURSES: Record<TrainingRole, Course> = {
  volunteer: { days: 20, tests: [20], testNextDay: true },
  trainee: { days: 27, tests: [8, 16, 24, 27], testNextDay: false },
};

export const TRAINING = {
  /** Share of a video that must be watched. */
  watchShare: 0.95,
  passPercent: 60,
  questionsPerTest: 10,
  /** A test stays closed until its language has this many questions. */
  minQuestions: 5,
  attemptsPerDay: 3,
  /** The app reports every 15 seconds. A longer silence is credited only up to this. */
  maxBeatSeconds: 60,
  beatGraceSeconds: 2,
} as const;
