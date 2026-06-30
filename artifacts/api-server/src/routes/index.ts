import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import companiesRouter from "./companies";
import jobsRouter from "./jobs";
import candidatesRouter from "./candidates";
import applicationsRouter from "./applications";
import dashboardRouter from "./dashboard";
import storageRouter from "./storage";
import candidatePortalRouter from "./candidate";
import billingRouter from "./billing";
import headHuntingRouter from "./head-hunting";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(companiesRouter);
router.use(jobsRouter);
router.use(candidatesRouter);
router.use(applicationsRouter);
router.use(dashboardRouter);
router.use(storageRouter);
router.use(candidatePortalRouter);
router.use(billingRouter);
router.use(headHuntingRouter);

export default router;
