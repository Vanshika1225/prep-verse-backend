import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import { httpStatusCodes } from "../../constants/statusCode.js";
import { UPLOAD_DIR } from "../notes&docs/notes&docs.upload.js";
import {
  ITEM_TYPES,
  STORAGE_LIMIT_BYTES,
  NotesFolder,
  NotesItem,
  NotesResource,
} from "./notes&docs.model.js";

const SORTS = {
  recent: { updatedAt: -1 },
  oldest: { createdAt: 1 },
  name: { title: 1 },
  size: { "file.size": -1 },
};

const badRequest = (message) =>
  Object.assign(new Error(message), {
    statusCode: httpStatusCodes.BAD_REQUEST,
  });

const toId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw badRequest("Invalid id.");
  return new mongoose.Types.ObjectId(id);
};

const escapeRegex = (text) =>
  String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pick = (obj = {}, keys) =>
  Object.fromEntries(
    keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]),
  );

const cleanTags = (tags) => {
  const list =
    typeof tags === "string"
      ? tags.split(",")
      : Array.isArray(tags)
        ? tags
        : [];
  const seen = new Map();

  list.forEach((t) => {
    const tag = String(t).trim().slice(0, 30);
    if (tag) seen.set(tag.toLowerCase(), tag);
  });

  return [...seen.values()].slice(0, 10);
};

const resolveFolder = async (userId, folderId) => {
  if (!folderId || folderId === "root") return null;

  const id = toId(folderId);
  const exists = await NotesFolder.exists({ _id: id, userId, deletedAt: null });
  if (!exists) throw badRequest("Folder not found.");

  return id;
};

const removeFiles = (items) =>
  Promise.all(
    items
      .filter((item) => item.file?.storedName)
      .map((item) =>
        fs.unlink(path.join(UPLOAD_DIR, item.file.storedName)).catch(() => {}),
      ),
  );

const getUsedBytes = async (userId) => {
  const [row] = await NotesItem.aggregate([
    { $match: { userId: toId(userId) } },
    { $group: { _id: null, total: { $sum: "$file.size" } } },
  ]);

  return row?.total || 0;
};

export const getOverview = async (userId) => {
  const uid = toId(userId);
  const live = { userId: uid, deletedAt: null };

  const [folders, documents, favoriteFolders, usedBytes] = await Promise.all([
    NotesFolder.countDocuments({ userId: uid, deletedAt: null }),
    NotesItem.countDocuments(live),
    NotesFolder.countDocuments({
      userId: uid,
      isFavorite: true,
      deletedAt: null,
    }),
    getUsedBytes(uid),
  ]);

  return {
    storage: {
      usedBytes,
      limitBytes: STORAGE_LIMIT_BYTES,
      percentage: Math.min(
        100,
        Math.round((usedBytes / STORAGE_LIMIT_BYTES) * 100),
      ),
    },
    stats: {
      folders,
      documents,
      favorites: favoriteFolders,
    },
  };
};

export const getFolders = async (userId, favorite) => {
  const uid = toId(userId);
  const query = { userId: uid, deletedAt: null };
  if (favorite === "true") query.isFavorite = true;

  const [folders, counts] = await Promise.all([
    NotesFolder.find(query).sort({ isFavorite: -1, createdAt: 1 }).lean(),
    NotesItem.aggregate([
      { $match: { userId: uid, deletedAt: null, folderId: { $ne: null } } },
      { $group: { _id: "$folderId", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  return folders.map((folder) => ({
    ...folder,
    parentFolderId: folder.parentFolderId?.toString() ?? null,
    itemCount: countMap.get(String(folder._id)) || 0,
  }));
};

export const createFolder = async (req) => {
  const userId = req.user.userId;
  const name = req.body.name.trim();
  const parentFolderId = await resolveFolder(userId, req.body.parentFolderId);

  try {
    const folder = await NotesFolder.create({ userId, name, parentFolderId });
    return { ...folder.toObject(), itemCount: 0 };
  } catch (err) {
    if (err.code === 11000) {
      const existing = await NotesFolder.findOne({
        userId,
        name,
        parentFolderId,
        deletedAt: null,
      }).lean();
      if (existing) return existing;
      throw badRequest("A folder with this name already exists.");
    }
    throw err;
  }
};

export const updateFolder = async (userId, id, body) => {
  const update = pick(body, ["name", "isFavorite"]);

  try {
    return await NotesFolder.findOneAndUpdate(
      { _id: toId(id), userId, deletedAt: null },
      update,
      {
        new: true,
        runValidators: true,
      },
    ).lean();
  } catch (err) {
    if (err.code === 11000) {
      throw badRequest("A folder with this name already exists.");
    }
    throw err;
  }
};

export const deleteFolder = async (userId, id) => {
  const deletedAt = new Date();
  const folder = await NotesFolder.findOne({
    _id: toId(id),
    userId,
    deletedAt: null,
  }).select("_id");
  if (!folder) return null;

  const folderIds = [folder._id];
  const seenFolderIds = new Set([String(folder._id)]);
  let frontier = [folder._id];

  while (frontier.length > 0) {
    const children = await NotesFolder.find({
      userId,
      parentFolderId: { $in: frontier },
    })
      .select("_id")
      .lean();
    frontier = children
      .map((child) => child._id)
      .filter((childId) => {
        const key = String(childId);
        if (seenFolderIds.has(key)) return false;
        seenFolderIds.add(key);
        folderIds.push(childId);
        return true;
      });
  }

  await NotesFolder.updateMany(
    { userId, _id: { $in: folderIds } },
    { deletedAt },
  );
  const { modifiedCount } = await NotesItem.updateMany(
    { userId, folderId: { $in: folderIds }, deletedAt: null },
    { deletedAt },
  );

  return {
    id: folder._id,
    foldersMovedToTrash: folderIds.length,
    itemsMovedToTrash: modifiedCount,
  };
};

export const getItems = async (userId, filters) => {
  const {
    view = "all",
    folderId,
    type,
    tag,
    search,
    sort = "recent",
  } = filters;
  const page = Math.max(parseInt(filters.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(filters.limit) || 12, 1), 50);

  const query = {
    userId: toId(userId),
    deletedAt: view === "trash" ? { $ne: null } : null,
  };

  if (view === "favorites") query.isFavorite = true;
  if (folderId) query.folderId = folderId === "root" ? null : toId(folderId);
  if (ITEM_TYPES.includes(type)) query.type = type;
  if (tag) query.tags = new RegExp(`^${escapeRegex(tag)}$`, "i");

  if (search?.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [
      { title: regex },
      { tags: regex },
      { "file.originalName": regex },
    ];
  }

  const [rows, total] = await Promise.all([
    NotesItem.find(query)
      .sort(view === "trash" ? { deletedAt: -1 } : SORTS[sort] || SORTS.recent)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    NotesItem.countDocuments(query),
  ]);

  const items = rows.map(({ content, ...rest }) => ({
    ...rest,
    preview: content.slice(0, 140),
  }));

  return {
    items,
    pagination: { page, limit, total, hasMore: page * limit < total },
  };
};

export const getItem = async (userId, id) => {
  return NotesItem.findOne({ _id: toId(id), userId }).lean();
};

export const createItem = async (req) => {
  const userId = req.user.userId;
  const {
    type = "note",
    title,
    content = "",
    linkUrl,
    tags,
    folderId,
  } = req.body;

  const item = await NotesItem.create({
    userId,
    folderId: await resolveFolder(userId, folderId),
    type,
    title,
    content: type === "note" ? content : "",
    linkUrl: type === "link" ? linkUrl : undefined,
    tags: cleanTags(tags),
  });

  return item;
};

export const uploadItem = async (req) => {
  const userId = req.user.userId;
  const file = req.file;
  const { title, tags, folderId } = req.body;

  try {
    const usedBytes = await getUsedBytes(userId);
    if (usedBytes + file.size > STORAGE_LIMIT_BYTES) {
      throw badRequest(
        "Storage limit reached. Delete some files or upgrade your plan.",
      );
    }

    const item = await NotesItem.create({
      userId,
      folderId: await resolveFolder(userId, folderId),
      type: "file",
      title: title?.trim() || path.parse(file.originalname).name,
      file: {
        storedName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      },
      tags: cleanTags(tags),
    });

    return item;
  } catch (err) {
    await fs.unlink(file.path).catch(() => {});
    throw err;
  }
};

export const updateItem = async (userId, id, body = {}) => {
  const update = pick(body, ["title", "content", "linkUrl", "isFavorite"]);

  if (body.tags !== undefined) update.tags = cleanTags(body.tags);
  if (body.folderId !== undefined) {
    update.folderId = await resolveFolder(userId, body.folderId);
  }

  const item = await NotesItem.findOneAndUpdate(
    { _id: toId(id), userId, deletedAt: null },
    update,
    { new: true, runValidators: true },
  ).lean();

  return item;
};

export const trashItem = async (userId, id) => {
  const item = await NotesItem.findOneAndUpdate(
    { _id: toId(id), userId, deletedAt: null },
    { deletedAt: new Date() },
  ).lean();
  if (!item) return null;

  return { id: item._id };
};

export const restoreItem = async (userId, id) => {
  const item = await NotesItem.findOne({
    _id: toId(id),
    userId,
    deletedAt: { $ne: null },
  });
  if (!item) return null;

  if (item.folderId) {
    const folderIds = [];
    const seenFolderIds = new Set();
    let parentFolderId = item.folderId;

    while (parentFolderId) {
      const folder = await NotesFolder.findOne({
      _id: parentFolderId,
      userId,
      })
      .select("_id parentFolderId")
      .lean();
      if (!folder || seenFolderIds.has(String(folder._id))) {
      item.folderId = null;
      break;
      }

      seenFolderIds.add(String(folder._id));
      folderIds.push(folder._id);
      parentFolderId = folder.parentFolderId;
    }

    if (folderIds.length > 0) {
      await NotesFolder.updateMany(
      { userId, _id: { $in: folderIds } },
      { deletedAt: null },
      );
    }
  }

  item.deletedAt = null;
  await item.save();

  return item;
};

export const deleteItemForever = async (userId, id) => {
  const item = await NotesItem.findOneAndDelete({
    _id: toId(id),
    userId,
    deletedAt: { $ne: null },
  });
  if (!item) return null;

  await removeFiles([item]);
  return { id: item._id };
};

export const getDownload = async (userId, id) => {
  const item = await NotesItem.findOne({
    _id: toId(id),
    userId,
    type: "file",
    deletedAt: null,
  }).lean();
  if (!item) return null;

  return {
    filePath: path.join(UPLOAD_DIR, item.file.storedName),
    fileName: item.file.originalName,
    mimeType: item.file.mimeType,
  };
};

export const getResources = async (filters) => {
  const { search, limit } = filters;
  const query = { isPublished: true };

  if (search?.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), "i");
    query.$or = [{ title: regex }, { description: regex }];
  }

  return NotesResource.find(query)
    .select("-fileUrl")
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 12, 50))
    .lean();
};

export const getResourceDownload = async (userId, id) => {
  const resource = await NotesResource.findOneAndUpdate(
    { _id: toId(id), isPublished: true },
    { $inc: { downloads: 1 } },
  ).lean();
  if (!resource) return null;

  return { url: resource.fileUrl };
};
