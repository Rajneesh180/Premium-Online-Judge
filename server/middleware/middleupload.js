import multer from 'multer';
import os from 'node:os';
import path from 'node:path';

export default multer({
    dest: path.join(os.tmpdir(), 'uploads', 'problems'),
    limits: { fileSize: 2 * 1024 * 1024, files: 2, fields: 20 }
});
