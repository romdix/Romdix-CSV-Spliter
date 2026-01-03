const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { splitFile } = require('./splitter');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure upload and output directories exist
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const OUTPUT_DIR = path.join(__dirname, 'outputs');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR);

// Multer setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({ storage });

// Routes
app.post('/api/split', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const { splitType, splitValue } = req.body; // splitType: 'rows' | 'size', splitValue: number

        if (!splitType || !splitValue) {
            return res.status(400).json({ error: 'Missing split configuration' });
        }

        const result = await splitFile(req.file, splitType, parseInt(splitValue), OUTPUT_DIR);

        res.json({ success: true, ...result });

    } catch (error) {
        console.error('Split error:', error);
        res.status(500).json({ error: 'Failed to process file', details: error.message });
    }
});

app.use('/download', express.static(OUTPUT_DIR));

// Serve React App
app.use(express.static(path.join(__dirname, '../client/dist')));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
