import { Router } from "express";
import { aiFetchLogger } from "../middlewares/aiFetchLogger";
import page from "./page";
import text from "./text";

const router = Router();

router.use(aiFetchLogger);
router.use("/", page);
router.use("/", text);

export default router;
