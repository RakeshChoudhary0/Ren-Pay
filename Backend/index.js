import app from "./src/app.js";
import envConfig from "./src/Config/env.config.js";
import "./src/Config/pg.js";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { initTokenCleanupCron } from "./src/corn/tokenCleanup.cron.js";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

let serviceAccount = null;
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
} else if (process.env.NODE_ENV !== "production") {
  serviceAccount = require("./src/Config/project-renpay-firebase-adminsdk-fbsvc-0934d91324.json");
  console.log("THIS IS WORKING")
}

if (!getApps().length && serviceAccount) {
  initializeApp({
    credential: cert(serviceAccount),
    projectId: "project-renpay",
  });
}

initTokenCleanupCron();

app.listen(envConfig.PORT, () => {
  console.log("Server is running on port", envConfig.PORT);
});
