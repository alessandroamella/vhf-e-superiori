import { Router } from "express";
import isAdmin from "../../middlewares/isAdmin";
import isLoggedIn from "../../middlewares/isLoggedIn";
import getRoute from "./get";
import updateRoute from "./update";

const router = Router();

router.use("/", getRoute);
router.use("/", isLoggedIn, isAdmin, updateRoute);

export default router;
