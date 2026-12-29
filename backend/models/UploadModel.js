// Uploaded image metadata (MongoDB; files are stored in GridFS).
import { getDb, runResult } from '../db/index.js';

const strip = (doc) => { if (!doc) return doc; const { _id, ...rest } = doc; return rest; };

const UploadModel = {
  async findById(env, id) {
    return strip(await getDb().collection('uploaded_images').findOne({ id }));
  },

  async create(env, { id, userId, filename, mimeType, size, r2Key, url, ts }) {
    await getDb().collection('uploaded_images').insertOne({
      id, user_id: userId, filename, mime_type: mimeType, size, r2_key: r2Key, url, created_at: ts
    });
    return runResult(0, 1);
  },

  async remove(env, id) {
    const r = await getDb().collection('uploaded_images').deleteOne({ id });
    return runResult(0, r.deletedCount);
  }
};

export default UploadModel;
