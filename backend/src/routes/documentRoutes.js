const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Document = require('../models/Document');
const documentService = require('../services/documentService');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    const unique = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, unique);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.txt', '.md', '.docx', '.markdown'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, TXT, MD, and DOCX files are allowed'));
    }
  }
});

// List all documents
router.get('/', async (req, res) => {
  try {
    const docs = await Document.find()
      .select('-chunks.embedding -content')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: docs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single document (without full embeddings)
router.get('/:id', async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id)
      .select('-chunks.embedding');
    if (!doc) return res.status(404).json({ success: false, error: 'Document not found' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Upload document
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const title = req.body.title || req.file.originalname;
    const tags = req.body.tags ? req.body.tags.split(',').map(t => t.trim()) : [];

    const doc = await documentService.createFromUpload(req.file, title, tags);

    res.status(201).json({
      success: true,
      message: 'Document uploaded and processing started',
      data: {
        id: doc._id,
        title: doc.title,
        status: doc.status
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Add text document manually
router.post('/text', async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    if (!title || !content) {
      return res.status(400).json({ success: false, error: 'title and content are required' });
    }

    const doc = await documentService.createFromText(
      title,
      content,
      tags || []
    );

    res.status(201).json({
      success: true,
      message: 'Text document created and processing started',
      data: { id: doc._id, title: doc.title, status: doc.status }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Reprocess a document
router.post('/:id/reprocess', async (req, res) => {
  try {
    const doc = await documentService.processDocument(req.params.id);
    res.json({
      success: true,
      message: 'Document reprocessed',
      data: { id: doc._id, status: doc.status, chunkCount: doc.chunks.length }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete document
router.delete('/:id', async (req, res) => {
  try {
    const doc = await Document.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ success: false, error: 'Document not found' });

    // Optionally remove file from disk
    if (doc.filename) {
      const fs = require('fs');
      const filePath = path.join(process.env.UPLOAD_DIR || './uploads', doc.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    res.json({ success: true, message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
