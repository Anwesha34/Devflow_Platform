import mongoose from 'mongoose';

export const ISSUE_TYPES = ['bug', 'task', 'feature'];
export const ISSUE_PRIORITIES = ['critical', 'high', 'medium', 'low'];
export const ISSUE_SEVERITIES = ['critical', 'high', 'medium', 'low'];
export const ISSUE_STATUSES = ['open', 'in_progress', 'in_review', 'resolved'];

const commentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    body: {
      type: String,
      required: [true, 'Comment body is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [1500, 'Comment cannot exceed 1500 characters'],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const activitySchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
    },
    fromValue: {
      type: String,
      default: '',
    },
    toValue: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const issueSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    key: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [4, 'Title must be at least 4 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    type: {
      type: String,
      enum: ISSUE_TYPES,
      default: 'task',
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: 'medium',
    },
    severity: {
      type: String,
      enum: ISSUE_SEVERITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: 'open',
    },
    environment: {
      type: String,
      enum: ['production', 'staging', 'local', ''],
      default: '',
    },
    stepsToReproduce: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Steps to reproduce cannot exceed 2000 characters'],
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    labels: {
      type: [String],
      default: [],
    },
    dueDate: {
      type: Date,
      default: null,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    activity: {
      type: [activitySchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

issueSchema.index({ project: 1, key: 1 }, { unique: true });
issueSchema.index({ project: 1, status: 1, priority: 1, type: 1 });
issueSchema.index({ createdAt: -1 });

export const Issue = mongoose.model('Issue', issueSchema);
