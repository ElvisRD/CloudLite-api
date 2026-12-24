import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import * as coreDataController from "../controllers/coreData.controller.js";

const router = Router();

router.post("/", asyncHandler(coreDataController.createData));
router.get("/", asyncHandler(coreDataController.listData));
router.get("/:id", asyncHandler(coreDataController.getData));
router.patch("/:id", asyncHandler(coreDataController.updateData));
router.delete("/:id", asyncHandler(coreDataController.deleteData));

export default router;
