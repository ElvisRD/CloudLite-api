import coreDataService from "../services/coreData.service.js";

export const createData = async (req, res) => {
  const data = await coreDataService.createData(req.body);
  res.status(201).json({ data });
};

export const listData = async (req, res) => {
  const data = await coreDataService.listData();
  res.status(200).json({ data });
};

export const getData = async (req, res) => {
  const data = await coreDataService.getData(req.params.id);
  res.status(200).json({ data });
};

export const updateData = async (req, res) => {
  const data = await coreDataService.updateData(req.params.id, req.body);
  res.status(200).json({ data });
};

export const deleteData = async (req, res) => {
  const deleted = await coreDataService.deleteData(req.params.id);
  res.status(200).json({ deleted });
}