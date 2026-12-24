import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import * as usersController from "../controllers/users.controller.js";

const router = Router();

router.post("/", asyncHandler(usersController.createUser));
router.get("/", asyncHandler(usersController.listUsers));
router.get("/email/:email", asyncHandler(usersController.findUsersByEmail));
router.get("/:id", asyncHandler(usersController.getUser));
router.patch("/:id", asyncHandler(usersController.updateUser));
router.delete("/:id", asyncHandler(usersController.deleteUser));

export default router;
