import { Router } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { validate } from "../middlewares/validate.js";
import {
  createUserSchema,
  emailParamsSchema,
  updateUserSchema,
} from "../schemas/users.schema.js";
import { idParamsSchema } from "../schemas/common.schema.js";
import * as usersController from "../controllers/users.controller.js";

const router = Router();

router.post("/", validate({ body: createUserSchema }), asyncHandler(usersController.createUser));
router.get("/", asyncHandler(usersController.listUsers));
router.get("/email/:email", validate({ params: emailParamsSchema }), asyncHandler(usersController.findUsersByEmail));
router.get("/:id", validate({ params: idParamsSchema }), asyncHandler(usersController.getUser));
router.patch("/:id", validate({ params: idParamsSchema, body: updateUserSchema }), asyncHandler(usersController.updateUser));
router.delete("/:id", validate({ params: idParamsSchema }), asyncHandler(usersController.deleteUser));

export default router;
