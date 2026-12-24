import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import * as coreDataController from "../controllers/coreData.controller.js";

const router = Router();

router.post("/", asyncHandler(coreDataController.createUser));
router.get("/", asyncHandler(coreDataController.listUsers));
router.get("/:id", asyncHandler(coreDataController.getUser));
router.patch("/:id", asyncHandler(coreDataController.updateUser));
router.delete("/:id", asyncHandler(coreDataController.deleteUser));

export default router;
