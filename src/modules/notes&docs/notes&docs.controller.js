import path from "path";
import { AUTH_MESSAGES } from "../../constants/messages.js";
import { httpStatusCodes } from "../../constants/statusCode.js";
import logger from "../../utils/logger.js";
import * as notesDocsService from "./notes&docs.service.js";

const INLINE_PREVIEW_TYPES = new Set([
  "application/pdf",
  "image/avif",
  "image/bmp",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const isHttpUrl = (url) => /^https?:\/\//i.test(url || "");

const sendError = (res, err) => {
  const status =
    err.statusCode ||
    (err.name === "ValidationError"
      ? httpStatusCodes.BAD_REQUEST
      : httpStatusCodes.INTERNAL_SERVER_ERROR);

  return res.status(status).json({
    success: false,
    message:
      status === httpStatusCodes.INTERNAL_SERVER_ERROR
        ? AUTH_MESSAGES.INTERNAL_SERVER_ERROR_MESSAGE
        : err.message,
  });
};

export const getOverview = async (req, res) => {
  try {
    const overview = await notesDocsService.getOverview(req.user.userId);

    return res.status(httpStatusCodes.OK).json({
      success: true,
      data: overview,
    });
  } catch (err) {
    logger.error("Get Overview Error:", err);
    return sendError(res, err);
  }
};

export const getFolders = async (req, res) => {
  try {
    const folders = await notesDocsService.getFolders(
      req.user.userId,
      req.query.favorite,
    );

    return res.status(httpStatusCodes.OK).json({
      success: true,
      data: folders,
    });
  } catch (err) {
    logger.error("Get Folders Error:", err);
    return sendError(res, err);
  }
};

export const createFolder = async (req, res) => {
  try {
    const { name, parentFolderId } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      (parentFolderId !== undefined &&
        parentFolderId !== null &&
        typeof parentFolderId !== "string")
    ) {
      return res.status(httpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid folder name and parent folder are required.",
      });
    }

    const folder = await notesDocsService.createFolder(req);

    return res.status(httpStatusCodes.CREATED).json({
      success: true,
      message: "Folder created successfully.",
      data: folder,
    });
  } catch (err) {
    logger.error("Create Folder Error:", err);
    return sendError(res, err);
  }
};

export const updateFolder = async (req, res) => {
  try {
    const { name, isFavorite } = req.body;

    if (
      (name !== undefined && (typeof name !== "string" || !name.trim())) ||
      (isFavorite !== undefined && typeof isFavorite !== "boolean")
    ) {
      return res.status(httpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid name, color or isFavorite is required.",
      });
    }

    const folder = await notesDocsService.updateFolder(
      req.user.userId,
      req.params.id,
      req.body,
    );

    if (!folder) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: AUTH_MESSAGES.FOLDER_NOT_FOUND,
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      message: "Folder updated successfully.",
      data: folder,
    });
  } catch (err) {
    logger.error("Update Folder Error:", err);
    return sendError(res, err);
  }
};

export const deleteFolder = async (req, res) => {
  try {
    const result = await notesDocsService.deleteFolder(
      req.user.userId,
      req.params.id,
    );

    if (!result) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: AUTH_MESSAGES.FOLDER_NOT_FOUND,
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      message: "Folder and its subfolders moved to Trash.",
      data: result,
    });
  } catch (err) {
    logger.error("Delete Folder Error:", err);
    return sendError(res, err);
  }
};

export const getItems = async (req, res) => {
  try {
    const data = await notesDocsService.getItems(req.user.userId, req.query);

    return res.status(httpStatusCodes.OK).json({
      success: true,
      data,
    });
  } catch (err) {
    logger.error("Get Items Error:", err);
    return sendError(res, err);
  }
};

export const getItem = async (req, res) => {
  try {
    const item = await notesDocsService.getItem(req.user.userId, req.params.id);

    if (!item) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: AUTH_MESSAGES.ITEM_NOT_FOUND,
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      data: item,
    });
  } catch (err) {
    logger.error("Get Item Error:", err);
    return sendError(res, err);
  }
};

export const createItem = async (req, res) => {
  try {
    const { type = "note", title, linkUrl } = req.body;

    if (
      !["note", "link"].includes(type) ||
      typeof title !== "string" ||
      !title.trim()
    ) {
      return res.status(httpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid type (note or link) and title are required.",
      });
    }

    if (type === "link" && !isHttpUrl(linkUrl)) {
      return res.status(httpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "A valid http(s) link is required.",
      });
    }

    const item = await notesDocsService.createItem(req);

    return res.status(httpStatusCodes.CREATED).json({
      success: true,
      message: "Item created successfully.",
      data: item,
    });
  } catch (err) {
    logger.error("Create Item Error:", err);
    return sendError(res, err);
  }
};

export const uploadItem = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(httpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "File is required (form field name: file).",
      });
    }

    const item = await notesDocsService.uploadItem(req);

    return res.status(httpStatusCodes.CREATED).json({
      success: true,
      message: "File uploaded successfully.",
      data: item,
    });
  } catch (err) {
    logger.error("Upload Item Error:", err);
    return sendError(res, err);
  }
};

export const updateItem = async (req, res) => {
  try {
    const { title, isFavorite, linkUrl } = req.body;

    if (
      (title !== undefined && (typeof title !== "string" || !title.trim())) ||
      (isFavorite !== undefined && typeof isFavorite !== "boolean") ||
      (linkUrl !== undefined && !isHttpUrl(linkUrl))
    ) {
      return res.status(httpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid title, isFavorite or linkUrl is required.",
      });
    }

    const item = await notesDocsService.updateItem(
      req.user.userId,
      req.params.id,
      req.body,
    );

    if (!item) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: AUTH_MESSAGES.ITEM_NOT_FOUND,
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      message: "Item updated successfully.",
      data: item,
    });
  } catch (err) {
    logger.error("Update Item Error:", err);
    return sendError(res, err);
  }
};

export const trashItem = async (req, res) => {
  try {
    const result = await notesDocsService.trashItem(
      req.user.userId,
      req.params.id,
    );

    if (!result) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: AUTH_MESSAGES.ITEM_NOT_FOUND,
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      message: "Item moved to Trash.",
      data: result,
    });
  } catch (err) {
    logger.error("Trash Item Error:", err);
    return sendError(res, err);
  }
};

export const restoreItem = async (req, res) => {
  try {
    const item = await notesDocsService.restoreItem(
      req.user.userId,
      req.params.id,
    );

    if (!item) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: AUTH_MESSAGES.ITEM_NOT_FOUND_IN_TRASH,
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      message: "Item restored successfully.",
      data: item,
    });
  } catch (err) {
    logger.error("Restore Item Error:", err);
    return sendError(res, err);
  }
};

export const deleteItemForever = async (req, res) => {
  try {
    const result = await notesDocsService.deleteItemForever(
      req.user.userId,
      req.params.id,
    );

    if (!result) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: AUTH_MESSAGES.ITEM_NOT_FOUND_IN_TRASH,
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      message: "Item deleted permanently.",
      data: result,
    });
  } catch (err) {
    logger.error("Delete Item Forever Error:", err);
    return sendError(res, err);
  }
};

export const downloadItem = async (req, res) => {
  try {
    const download = await notesDocsService.getDownload(
      req.user.userId,
      req.params.id,
    );

    if (!download) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "File not found.",
      });
    }

    const handleSendError = (err) => {
      if (err && !res.headersSent) {
        res.status(httpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "File not found on server.",
        });
      }
    };

    if (
      req.query.preview === "true" &&
      INLINE_PREVIEW_TYPES.has(download.mimeType)
    ) {
      res.setHeader("Content-Disposition", "inline");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.type(download.mimeType);
      return res.sendFile(path.resolve(download.filePath), handleSendError);
    }

    return res.download(
      download.filePath,
      download.fileName,
      handleSendError,
    );
  } catch (err) {
    logger.error("Download Item Error:", err);
    return sendError(res, err);
  }
};

export const getResources = async (req, res) => {
  try {
    const resources = await notesDocsService.getResources(req.query);

    return res.status(httpStatusCodes.OK).json({
      success: true,
      data: resources,
    });
  } catch (err) {
    logger.error("Get Resources Error:", err);
    return sendError(res, err);
  }
};

export const downloadResource = async (req, res) => {
  try {
    const result = await notesDocsService.getResourceDownload(
      req.user.userId,
      req.params.id,
    );

    if (!result) {
      return res.status(httpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Resource not found.",
      });
    }

    return res.status(httpStatusCodes.OK).json({
      success: true,
      data: result,
    });
  } catch (err) {
    logger.error("Download Resource Error:", err);
    return sendError(res, err);
  }
};
