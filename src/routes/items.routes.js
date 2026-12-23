import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import * as itemsController from "../controllers/items.controller.js";

const router = Router();

router.post("/", asyncHandler(itemsController.createItem));
router.get("/", asyncHandler(itemsController.listItems));
router.get("/:id", asyncHandler(itemsController.getItem));
router.delete("/:id", asyncHandler(itemsController.deleteItem));

export default router;
