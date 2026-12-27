import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { notFound } from "./middleware/notFound";
import { generalLimit } from "./middleware/rateLimit";
import routes from "./routes";
import deletionPage from "./routes/deletion-page.routes";
import verifyPage from "./routes/verify-page.routes";

const app = express();

// Set TRUST_PROXY=1 behind a host such as Render or Railway, so rate limits see the visitor's address.
if (env.trustProxy) app.set("trust proxy", env.trustProxy);

app.use(helmet());
app.use(cors({ origin: env.corsOrigins.length ? env.corsOrigins : true }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));
// The query string is left out of logs because it can carry a mobile number.
morgan.token("path", (req) => (req as express.Request).originalUrl.split("?")[0] ?? "");
app.use(morgan(":method :path :status :response-time ms"));

app.use("/account-deletion", generalLimit, deletionPage);
app.use("/verify", generalLimit, verifyPage);
app.use("/api", generalLimit, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
