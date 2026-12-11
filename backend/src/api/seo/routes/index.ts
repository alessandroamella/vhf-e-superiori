import { Router } from "express";
import { aiFetchLogger } from "../middlewares/aiFetchLogger";
import og from "./og";
import page from "./page";
import text from "./text";

const router = Router();

router.use(aiFetchLogger);
router.use("/", page);
router.use("/", og);
router.use("/", text);

export default router;
