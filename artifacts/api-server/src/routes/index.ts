import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import walletRouter from "./wallet";
import providersRouter from "./providers";
import servicesRouter from "./services";
import categoriesRouter from "./categories";
import ordersRouter from "./orders";
import bannersRouter from "./banners";
import settingsRouter from "./settings";
import uploadsRouter from "./uploads";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(walletRouter);
router.use(providersRouter);
router.use(servicesRouter);
router.use(categoriesRouter);
router.use(ordersRouter);
router.use(bannersRouter);
router.use(settingsRouter);
router.use(uploadsRouter);
router.use(adminRouter);

export default router;
