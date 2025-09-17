const router = require('express').Router();
const { randomUUID } = require('crypto');
const path = require('path');
const fse = require('fs-extra');
const Upload = require('../models/Upload/Upload');

const DATA_DIR = path.join(__dirname, '..', '..', 'data', 'uploads');
const ensureDirs = (base) => { fse.ensureDirSync(path.join(base,'chunks')); fse.ensureDirSync(path.join(base,'final')); };
const isMimeAllowed = (m) => new Set(['video/mp4','video/quicktime','application/pdf','image/png','image/jpeg']).has(m);

router.post('/init', async (req,res)=>{
  try{
    const { filename, size, mime, chunkSize } = req.body || {};
    if(!filename || !size || !mime) return res.status(400).json({ error:'filename_size_mime_required' });
    if(size > 1_000_000_000) return res.status(413).json({ error:'file_too_large' });
    if(!isMimeAllowed(mime)) return res.status(415).json({ error:'unsupported_media_type' });

    const cs = Number(chunkSize) > 0 ? Number(chunkSize) : 5 * 1024 * 1024;
    const totalChunks = Math.ceil(size / cs);
    const uploadId = randomUUID();

    const base = path.join(DATA_DIR, uploadId);
    ensureDirs(base);

    await Upload.create({ uploadId, filename, mime, size, chunkSize: cs, totalChunks, uploadedChunks: [], bytes: 0, status: 'active' });
    res.json({ uploadId, chunkSize: cs, totalChunks });
  }catch(e){ console.error(e); res.status(500).json({ error:'init_failed' }); }
});

router.get('/:id/status', async (req,res)=>{
  try{
    const up = await Upload.findOne({ uploadId: req.params.id }).lean();
    if(!up) return res.status(404).json({ error:'not_found' });
    res.json({ uploadedChunks: up.uploadedChunks, totalChunks: up.totalChunks, bytes: up.bytes, status: up.status, createdAt: up.createdAt });
  }catch(e){ console.error(e); res.status(500).json({ error:'status_failed' }); }
});

// PUT chunk with idempotency: write to .tmp then rename to .part, update DB only after fs success
router.put('/:id/chunk/:index', async (req,res)=>{
  try{
    const uploadId = req.params.id;
    const idx = Number(req.params.index);
    if(!Number.isInteger(idx) || idx < 0) return res.status(400).json({ error:'bad_index' });

    const up = await Upload.findOne({ uploadId });
    if(!up) return res.status(404).json({ error:'not_found' });
    if(idx >= up.totalChunks) return res.status(400).json({ error:'index_out_of_range' });
    if(up.status !== 'active') return res.status(409).json({ error:'not_active' });

    // Validate Content-Length if provided to catch truncated/mismatched chunks
    const cl = req.headers['content-length'];
    if (cl !== undefined) {
      const expectedSize = (idx === up.totalChunks - 1)
        ? (up.size - (up.chunkSize * (up.totalChunks - 1)))
        : up.chunkSize;
      const provided = Number(cl);
      if (!Number.isFinite(provided) || provided < 0) {
        return res.status(400).json({ error:'bad_content_length' });
      }
      if (provided !== expectedSize) {
        return res.status(400).json({ error:'bad_chunk_size', expected: expectedSize, got: provided });
      }
    }

    const base = path.join(DATA_DIR, uploadId, 'chunks');
    await fse.ensureDir(base);
    const partPath = path.join(base, `${idx}.part`);
    const tmpPath = `${partPath}.tmp`;

    // Idempotency: if the part already exists, short-circuit
    if(await fse.pathExists(partPath)){
      return res.json({ stored: true, alreadyStored: true });
    }

    // Stream request body to tmp file
    await new Promise((resolve, reject)=>{
      const ws = fse.createWriteStream(tmpPath);
      req.on('error', reject);
      ws.on('error', reject);
      ws.on('finish', resolve);
      req.pipe(ws);
    });

    // Atomically move tmp -> final part
    await fse.move(tmpPath, partPath, { overwrite: true });

    // Determine bytes written
    const stat = await fse.stat(partPath);
    const bytesWritten = stat.size;

    // Update DB with idempotency under concurrency:
    // First, add the chunk index; only if it was newly added, increment bytes.
    const addedRes = await Upload.updateOne(
      { uploadId },
      { $addToSet: { uploadedChunks: idx } }
    );
    if (addedRes && addedRes.modifiedCount > 0) {
      await Upload.updateOne(
        { uploadId },
        { $inc: { bytes: bytesWritten } }
      );
    }

    return res.json({ stored: true, bytesReceived: bytesWritten });
  }catch(e){
    console.error(e);
    // Cleanup tmp on failure
    try{ await fse.remove((path.join(DATA_DIR, req.params.id, 'chunks', `${req.params.index}.part.tmp`))); }catch(_){ }
    return res.status(500).json({ error:'chunk_failed' });
  }
});

module.exports = router;