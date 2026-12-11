import mongoose from "mongoose";
import { envs } from "../../shared/envs";
import { logger } from "../../shared/logger";

mongoose.set("strictQuery", false);

mongoose.connection.on("error", (err) => {
  logger.error("Error while connecting to MongoDB");
  logger.error(err);
});
mongoose.connection.on("connecting", () => {
  logger.info("Connecting to MongoDB");
});
mongoose.connection.on("connected", () => {
  logger.info("Connected to MongoDB");
});
mongoose.connection.on("reconnected", () => {
  logger.info("Reconnected to MongoDB");
});
mongoose.connection.on("disconnecting", () => {
  logger.info("Disconnecting from MongoDB");
});
mongoose.connection.on("disconnected", () => {
  logger.info("Disconnected from MongoDB");
});

(async () => {
  try {
    // never log the credentials in the URI
    logger.debug(
      `Connecting to MongoDB at ${envs.MONGODB_URI.replace(/\/\/[^@/]*@/, "//***@")}`,
    );
    await mongoose.connect(envs.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
  } catch (err) {
    logger.error("Error while connecting to MongoDB");
    logger.error(err);
    process.exit(1);
  }
})();
