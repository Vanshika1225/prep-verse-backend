import express from "express";
import {
  getOverview,
  getFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  getItems,
  getItem,
  createItem,
  uploadItem,
  updateItem,
  trashItem,
  restoreItem,
  deleteItemForever,
  downloadItem,
  getResources,
  downloadResource,
} from "./notes&docs.controller.js";
import { verifyAccessToken } from "../../middleware/auth.middleware.js";
import { uploadFile } from "./notes&docs.upload.js";

const router = express.Router();

router.get("/overview", verifyAccessToken, getOverview);

router.get("/folders", verifyAccessToken, getFolders);
router.post("/folders", verifyAccessToken, createFolder);
router.patch("/folders/:id", verifyAccessToken, updateFolder);
router.delete("/folders/:id", verifyAccessToken, deleteFolder);

router.get("/items", verifyAccessToken, getItems);
router.get("/items/:id", verifyAccessToken, getItem);
router.post("/items", verifyAccessToken, createItem);
router.post("/items/upload", verifyAccessToken, uploadFile, uploadItem);
router.patch("/items/:id", verifyAccessToken, updateItem);
router.delete("/items/:id", verifyAccessToken, trashItem);
router.patch("/items/:id/restore", verifyAccessToken, restoreItem);
router.delete("/items/:id/permanent", verifyAccessToken, deleteItemForever);
router.get("/items/:id/download", verifyAccessToken, downloadItem);

router.get("/resources", verifyAccessToken, getResources);
router.get("/resources/:id/download", verifyAccessToken, downloadResource);

export default router;
