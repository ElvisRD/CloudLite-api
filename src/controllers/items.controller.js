import * as itemsService from "../services/items.service.js";

export const createItem = async (req, res) => {
  const item = await itemsService.createItem(req.body);
  res.status(201).json({ item });
};

export const listItems = async (req, res) => {
  const items = await itemsService.listItems();
  res.status(200).json({ items });
};

export const getItem = async (req, res) => {
  const item = await itemsService.getItem(req.params.id);
  res.status(200).json({ item });
};

export const deleteItem = async (req, res) => {
  const deleted = await itemsService.deleteItem(req.params.id);
  res.status(200).json({ deleted });
};
