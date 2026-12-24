import * as usersService from "../services/users.service.js";

export const createUser = async (req, res) => {
  const user = await usersService.createUser(req.body);
  res.status(201).json({ user });
};

export const listUsers = async (req, res) => {
  const users = await usersService.listUsers();
  res.status(200).json({ users });
};

export const getUser = async (req, res) => {
  const user = await usersService.getUser(req.params.id);
  res.status(200).json({ user });
};

export const findUsersByEmail = async (req, res) => {
  const users = await usersService.findUsersByEmail(req.params.email);
  res.status(200).json({ users });
};

export const updateUser = async (req, res) => {
  const user = await usersService.updateUser(req.params.id, req.body);
  res.status(200).json({ user });
};

export const deleteUser = async (req, res) => {
  const deleted = await usersService.deleteUser(req.params.id);
  res.status(200).json({ deleted });
};
