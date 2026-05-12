import { Router, type IRouter } from "express";
import healthRouter from "./health";
import invoicesRouter from "./invoices";
import dashboardRouter from "./dashboard";
import contractsRouter from "./contracts";

const router: IRouter = Router();

router.use(healthRouter);
router.use(invoicesRouter);
router.use(dashboardRouter);
router.use(contractsRouter);

export default router;
