const mongoose = require('mongoose');

const UploadSchema = new mongoose.Schema({
  uploadId: { type: String, required: true, unique: true },
  filename: { type: String, required: true },
  mime: { type: String, required: true },
  size: { type: Number, required: true },
  chunkSize: { type: Number, required: true },
  totalChunks: { type: Number, required: true },
  uploadedChunks: { type: [Number], default: [] },
  bytes: { type: Number, default: 0 },
  status: { type: String, enum: ['active','completed','aborted'], default: 'active' },
  finalPath: { type: String }
},{ timestamps:true });

module.exports = mongoose.model('Upload', UploadSchema);