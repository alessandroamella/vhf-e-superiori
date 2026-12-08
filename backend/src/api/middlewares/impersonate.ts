import { NextFunction, Request, Response } from "express";
import { logger } from "../../shared";
import { User, UserDoc } from "../auth/models";
import { getClientIp } from "../utils/clientIp";

const impersonate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const user = req.user as UserDoc;
  if (!user?.isDev) {
    return next();
  }

  const impersonateId = req.header("x-impersonate-user");

  if (impersonateId && typeof impersonateId === "string") {
    try {
      const targetUser = await User.findById(impersonateId);

      if (targetUser) {
        logger.warn(
          `DEV ${user.callsign} (${user._id}) is impersonating ${targetUser.callsign} (${targetUser._id}) ip ${getClientIp(req)} ${req.method} ${req.originalUrl}`,
        );

        // Keep a reference to the real user for audit purposes; for the app
        // logic we now "are" the target user.
        req.realUser = user;
        req.user = targetUser;
      }
    } catch (err) {
      logger.error("Error during impersonation");
      logger.error(err);
    }
  }

  next();
};

export default impersonate;
