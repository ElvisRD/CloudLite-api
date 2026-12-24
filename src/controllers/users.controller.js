import * as userService from "../services/user.service.js";

export const createUser = async (req, res) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({ user });
};

export const listUsers = async (req, res) => {
  const users = await userService.listUsers();
  res.status(200).json({ users });
};

export const getUser = async (req, res) => {
  const user = await userService.getUser(req.params.id);
  res.status(200).json({ user });
};

export const findUsersByEmail = async (req, res) => {
  const users = await userService.findUsersByEmail(req.params.email);
  res.status(200).json({ users });
};

export const updateUser = async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body);
  res.status(200).json({ user });
};

export const deleteUser = async (req, res) => {
  const deleted = await userService.deleteUser(req.params.id);
  res.status(200).json({ deleted });
};
