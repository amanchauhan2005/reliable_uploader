# Reliable Chunked Upload Service

A fault-tolerant file upload system with pause/resume, per-chunk checksums, and idempotent retries.

## Features

- **Chunked Uploads**: Split large files into manageable chunks (default 5MB)
- **Pause/Resume**: Resume uploads from where they left off
- **Idempotent Retries**: Safe to retry failed chunks without duplication
- **Progress Tracking**: Real-time upload progress via server-side state
- **Crash Recovery**: Atomic file operations with temporary files
- **MIME Validation**: Whitelist allowed file types for security

## Architecture

```
Client → API → MongoDB (session state) + Local Storage (chunks)
```

### API Endpoints

- `POST /upload/init` - Create upload session
- `GET /upload/:id/status` - Get upload progress
- `PUT /upload/:id/chunk/:index` - Upload individual chunk
- `POST /upload/:id/complete` - Assemble final file (Day 3)
- `DELETE /upload/:id` - Abort upload (Day 3)

## Tech Stack

- **Backend**: Node.js, Express, MongoDB
- **File Storage**: Local filesystem (chunks + final files)
- **Session Management**: MongoDB with atomic updates

## Day 1 Implementation

✅ **Completed Features:**
- Upload session initialization
- Progress tracking via server-side state
- Basic validation and security
- MongoDB integration
- Directory structure setup

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Installation

1. Clone the repository
```bash
git clone <your-repo-url>
cd reliable-uploader
```

2. Install dependencies
```bash
cd backend
npm install
```

3. Start MongoDB (if using local)
```bash
# Windows
net start MongoDB

# Or use MongoDB Atlas (recommended)
```

4. Start the server
```bash
npm run dev
```

### Testing with Postman

1. **Create Upload Session**
   - Method: POST
   - URL: `http://localhost:3000/upload/init`
   - Body (JSON):
   ```json
   {
     "filename": "demo.pdf",
     "size": 10485760,
     "mime": "application/pdf",
     "chunkSize": 5242880
   }
   ```

2. **Check Status**
   - Method: GET
   - URL: `http://localhost:3000/upload/{uploadId}/status`

3. **Upload Chunk** (Day 2)
   - Method: PUT
   - URL: `http://localhost:3000/upload/{uploadId}/chunk/0`
   - Body: Binary (select any small file)

## Project Structure

```
reliable-uploader/
├── backend/
│   ├── src/
│   │   ├── app.js              # Express server setup
│   │   ├── routes/
│   │   │   └── upload.js       # Upload endpoints
│   │   └── models/
│   │       └── Upload/
│   │           └── Upload.js   # MongoDB schema
│   ├── data/
│   │   └── uploads/            # File storage
│   └── package.json
└── README.md
```

## CS Fundamentals Demonstrated

- **Operating Systems**: File I/O, atomic operations, streaming
- **Databases**: ACID properties, atomic updates, indexing
- **Networking**: HTTP protocols, idempotency, error handling
- **System Design**: Fault tolerance, scalability, state management

## Development Roadmap

- [x] Day 1: Session management and progress tracking
- [x] Day 2: Chunk upload with idempotency
- [ ] Day 3: File assembly and completion
- [ ] Day 4: Frontend with progress UI
- [ ] Day 5: Security and rate limiting
- [ ] Day 6: Checksum verification
- [ ] Day 7: Cleanup and monitoring

## License

MIT
