import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { uploadImageToGridFS } from '../services/storage/gridfs.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '../uploads');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/lnf_ldce';

async function migrate() {
  console.log('--- STARTING MIGRATION TO MONGODB GRIDFS ---');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB:', mongoose.connection.name);

  const foundColl = mongoose.connection.db.collection('founditems');
  const lostColl = mongoose.connection.db.collection('lostitems');

  const allFound = await foundColl.find({}).toArray();
  const allLost = await lostColl.find({}).toArray();

  console.log(`Found Items in DB: ${allFound.length}`);
  console.log(`Lost Items in DB: ${allLost.length}`);

  let migratedCount = 0;
  let clearedCount = 0;

  // Process Found Items
  for (const item of allFound) {
    if (item.imageUrl) {
      if (item.imageUrl.includes('/uploads/')) {
        // Extract local filename
        const filename = item.imageUrl.split('/uploads/').pop();
        const filePath = path.join(uploadsDir, filename);

        if (fs.existsSync(filePath)) {
          const buffer = await fs.promises.readFile(filePath);
          const ext = path.extname(filename).toLowerCase();
          const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

          const uploadResult = await uploadImageToGridFS(buffer, filename, mime);
          await foundColl.updateOne(
            { _id: item._id },
            {
              $set: { imageId: uploadResult.fileId },
              $unset: { imageUrl: 1 },
            }
          );
          console.log(`✔ Migrated local file for "${item.title}" -> GridFS ID: ${uploadResult.fileId}`);
          migratedCount++;
        } else {
          // File not found on disk, unset imageUrl
          await foundColl.updateOne(
            { _id: item._id },
            {
              $set: { imageId: null },
              $unset: { imageUrl: 1 },
            }
          );
          console.log(`- Removed missing local reference for "${item.title}"`);
          clearedCount++;
        }
      } else {
        // External URL (e.g. Unsplash) - remove imageUrl and set imageId: null
        await foundColl.updateOne(
          { _id: item._id },
          {
            $set: { imageId: null },
            $unset: { imageUrl: 1 },
          }
        );
        console.log(`- Cleared external URL for "${item.title}"`);
        clearedCount++;
      }
    } else if (!item.imageId) {
      await foundColl.updateOne({ _id: item._id }, { $set: { imageId: null } });
    }
  }

  // Process Lost Items
  for (const item of allLost) {
    if (item.imageUrl) {
      if (item.imageUrl.includes('/uploads/')) {
        const filename = item.imageUrl.split('/uploads/').pop();
        const filePath = path.join(uploadsDir, filename);

        if (fs.existsSync(filePath)) {
          const buffer = await fs.promises.readFile(filePath);
          const ext = path.extname(filename).toLowerCase();
          const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

          const uploadResult = await uploadImageToGridFS(buffer, filename, mime);
          await lostColl.updateOne(
            { _id: item._id },
            {
              $set: { imageId: uploadResult.fileId },
              $unset: { imageUrl: 1 },
            }
          );
          console.log(`✔ Migrated local file for Lost "${item.title}" -> GridFS ID: ${uploadResult.fileId}`);
          migratedCount++;
        } else {
          await lostColl.updateOne(
            { _id: item._id },
            {
              $set: { imageId: null },
              $unset: { imageUrl: 1 },
            }
          );
          clearedCount++;
        }
      } else {
        await lostColl.updateOne(
          { _id: item._id },
          {
            $set: { imageId: null },
            $unset: { imageUrl: 1 },
          }
        );
        clearedCount++;
      }
    } else if (!item.imageId) {
      await lostColl.updateOne({ _id: item._id }, { $set: { imageId: null } });
    }
  }

  console.log(`\nMigration completed: ${migratedCount} files imported into GridFS, ${clearedCount} imageUrl fields removed.`);

  // Verify GridFS collections
  const fsFilesCount = await mongoose.connection.db.collection('fs.files').countDocuments();
  const fsChunksCount = await mongoose.connection.db.collection('fs.chunks').countDocuments();
  console.log(`GridFS Status: fs.files count = ${fsFilesCount}, fs.chunks count = ${fsChunksCount}`);

  // Clean up server/uploads/ directory files (except .gitkeep)
  if (fs.existsSync(uploadsDir)) {
    const files = await fs.promises.readdir(uploadsDir);
    for (const f of files) {
      if (f !== '.gitkeep') {
        await fs.promises.unlink(path.join(uploadsDir, f));
      }
    }
    console.log(`✔ Cleaned up disk files from ${uploadsDir}`);
  }

  await mongoose.disconnect();
}

migrate().catch(console.error);
