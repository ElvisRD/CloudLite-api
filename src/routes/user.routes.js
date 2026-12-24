import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { validate } from "../middlewares/validate.js";
import {
  createUserSchema,
  emailParamsSchema,
  updateUserSchema,
} from "../schemas/user.schema.js";
import { idParamsSchema } from "../schemas/common.schema.js";
import * as userController from "../controllers/users.controller.js";

const router = Router();

router.post("/", validate({ body: createUserSchema }), asyncHandler(userController.createUser));
router.get("/", asyncHandler(userController.listUsers));
router.get("/email/:email", validate({ params: emailParamsSchema }), asyncHandler(userController.findUsersByEmail));
router.get("/:id", validate({ params: idParamsSchema }), asyncHandler(userController.getUser));
router.patch("/:id", validate({ params: idParamsSchema, body: updateUserSchema }), asyncHandler(userController.updateUser));
router.delete("/:id", validate({ params: idParamsSchema }), asyncHandler(userController.deleteUser));

export default router;
