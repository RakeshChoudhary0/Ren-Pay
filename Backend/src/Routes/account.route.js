import { Router } from "express";
import {
  useGetAccountBalance,
  useFindUserAccount,
  getRecentTrasaction,
  registerUserFid,
} from "../Features/Account/account.controller.js";
import { authMiddleware } from "../Middlewares/AuthMiddleWare.js";

const router = Router();

router.get("/", authMiddleware, useGetAccountBalance);
router.get("/search", authMiddleware, useFindUserAccount);
router.get("/transaction", authMiddleware, getRecentTrasaction);
router.post("/notification/register-fid", authMiddleware, registerUserFid);
export default router;
