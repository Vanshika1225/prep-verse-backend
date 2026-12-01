import mongoose from "mongoose";

export const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024 * 1024;
export const ITEM_TYPES = ["note", "file", "link"];

const notesFolderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

notesFolderSchema.index({ userId: 1, name: 1 }, { unique: true });

const notesItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    folderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "NotesFolder",
      default: null,
    },
    type: {
      type: String,
      enum: ITEM_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    content: {
      type: String,
      default: "",
      maxlength: 100000,
    },
    linkUrl: {
      type: String,
      trim: true,
    },
    file: {
      storedName: String,
      originalName: String,
      mimeType: String,
      size: { type: Number, default: 0 },
    },
    tags: [{ type: String, trim: true }],
    isFavorite: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

notesItemSchema.index({ userId: 1, deletedAt: 1, updatedAt: -1 });
notesItemSchema.index({ userId: 1, folderId: 1 });
notesItemSchema.index({ userId: 1, tags: 1 });

const notesResourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    fileUrl: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      default: "PDF",
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    downloads: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

const NotesFolder = mongoose.model("NotesFolder", notesFolderSchema);
const NotesItem = mongoose.model("NotesItem", notesItemSchema);
const NotesResource = mongoose.model("NotesResource", notesResourceSchema);

export { NotesFolder, NotesItem, NotesResource };