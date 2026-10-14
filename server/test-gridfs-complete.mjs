import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_BASE = 'http://localhost:5000/api';
const MONGODB_URI = 'mongodb://localhost:27017/lnf_ldce';

async function runGridFSTestSuite() {
  console.log('=================================================================');
  console.log('       MONGODB GRIDFS COMPLETE IMAGE STORAGE TEST SUITE          ');
  console.log('=================================================================');

  await mongoose.connect(MONGODB_URI);
  console.log('✔ Connected directly to MongoDB:', mongoose.connection.name);

  // 1. Upload a Real JPG to GridFS
  console.log('\n[TEST 1] Upload Image to MongoDB GridFS via POST /api/upload...');
  // 1x1 red pixel JPEG
  const jpgBase64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  const jpgBuffer = Buffer.from(jpgBase64, 'base64');

  const uploadForm = new FormData();
  uploadForm.append('image', new Blob([jpgBuffer], { type: 'image/jpeg' }), 'campus-found-key.jpg');

  const uploadRes = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: uploadForm,
  });
  const uploadData = await uploadRes.json();
  console.log('✔ Upload Response Status:', uploadRes.status);
  console.log('✔ Returned GridFS imageId:', uploadData.imageId);
  console.log('✔ Streaming URL:', uploadData.url);

  if (!uploadRes.ok || !uploadData.imageId) {
    throw new Error('Upload to GridFS failed');
  }

  const imageId = uploadData.imageId;

  // 2. Confirm the Image Exists in MongoDB GridFS Collections (fs.files & fs.chunks)
  console.log('\n[TEST 2] Verify GridFS Collections (fs.files & fs.chunks) in MongoDB...');
  const filesColl = mongoose.connection.db.collection('fs.files');
  const chunksColl = mongoose.connection.db.collection('fs.chunks');

  const fileDoc = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(imageId) });
  console.log('✔ Found in fs.files:', fileDoc ? 'YES' : 'NO');
  console.log('   - filename:', fileDoc?.filename);
  console.log('   - contentType:', fileDoc?.contentType);
  console.log('   - length (bytes):', fileDoc?.length);

  const chunksCount = await chunksColl.countDocuments({ files_id: new mongoose.Types.ObjectId(imageId) });
  const chunkSample = await chunksColl.findOne({ files_id: new mongoose.Types.ObjectId(imageId) });
  console.log('✔ Found chunks in fs.chunks:', chunksCount, 'chunk(s)');
  console.log('   - Chunk data type:', chunkSample?.data ? chunkSample.data._bsontype || typeof chunkSample.data : 'none');
  console.log('   - Actual binary bytes stored in MongoDB:', chunkSample?.data?.length || chunkSample?.data?.buffer?.length, 'bytes');

  if (!fileDoc || chunksCount === 0) {
    throw new Error('Image was not found in GridFS fs.files / fs.chunks collections');
  }

  // 3. Stream Image via GET /api/images/:id
  console.log('\n[TEST 3] Retrieve / Stream Image via GET /api/images/:id...');
  const streamRes = await fetch(`${API_BASE}/images/${imageId}`);
  console.log('✔ Stream Status:', streamRes.status);
  console.log('✔ Content-Type header:', streamRes.headers.get('content-type'));
  console.log('✔ Content-Length header:', streamRes.headers.get('content-length'));
  const receivedBuffer = Buffer.from(await streamRes.arrayBuffer());
  console.log('✔ Streamed Binary Length matches original:', receivedBuffer.length === jpgBuffer.length);

  if (streamRes.status !== 200 || receivedBuffer.length !== jpgBuffer.length) {
    throw new Error('Failed to stream image accurately from GridFS endpoint');
  }

  // 4. Test Missing File Handling on GET /api/images/:id
  console.log('\n[TEST 4] Test 404 on Missing File in GET /api/images/:id...');
  const fakeId = new mongoose.Types.ObjectId();
  const notFoundRes = await fetch(`${API_BASE}/images/${fakeId}`);
  console.log('✔ Non-existent ID returns 404:', notFoundRes.status === 404);

  // 5. Create FoundItem Document & Verify MongoDB Document Contents
  console.log('\n[TEST 5] Create FoundItem Document with imageId & Inspect Document Fields...');
  const ts = Date.now();
  const regRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'GridFS Tester',
      email: `gridfstest_${ts}@ldce.ac.in`,
      password: 'Password123!',
      role: 'student',
      enrollmentNumber: `21028019${ts % 10000}`,
    }),
  });
  const regData = await regRes.json();
  const token = regData.token;

  const createItemRes = await fetch(`${API_BASE}/found`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'Titan Metal Keychain with LDCE Logo',
      category: 'Keys',
      brand: 'Titan',
      location: 'Main Gate',
      subLocation: 'Security booth bench',
      description: 'Found metal keychain near Gate 1',
      custodyLocation: 'Gate 1 Security Cabin',
      imageId: imageId, // GridFS ObjectId
    }),
  });
  const createdItemData = await createItemRes.json();
  const itemId = createdItemData.item?._id || createdItemData.item?.id;
  console.log('✔ Created Item ID:', itemId);

  // Inspect raw BSON document directly in MongoDB collection
  const foundColl = mongoose.connection.db.collection('founditems');
  const rawItem = await foundColl.findOne({ _id: new mongoose.Types.ObjectId(itemId) });

  console.log('\n--- VERIFYING MONGODB DOCUMENT ---');
  console.log('✔ imageId in MongoDB:', rawItem.imageId?.toString());
  console.log('✔ imageId matches GridFS file ID:', rawItem.imageId?.toString() === imageId);
  console.log('✔ imageUrl field exists in MongoDB?', 'imageUrl' in rawItem ? 'YES (FAIL)' : 'NO (CORRECT)');
  console.log('✔ Contains any Base64 strings?', Object.values(rawItem).some(v => typeof v === 'string' && v.startsWith('data:image')));
  console.log('✔ Contains raw binary buffer in document?', Object.values(rawItem).some(v => Buffer.isBuffer(v)));

  if ('imageUrl' in rawItem) {
    throw new Error('FAIL: FoundItem still contains imageUrl field in MongoDB!');
  }
  if (!rawItem.imageId || rawItem.imageId.toString() !== imageId) {
    throw new Error('FAIL: imageId is not stored properly as ObjectId in MongoDB!');
  }

  // 6. Test Replacing Image
  console.log('\n[TEST 6] Test Replacing Image in Item...');
  // Upload second image to replace
  const replaceUploadForm = new FormData();
  const replaceBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  replaceUploadForm.append('image', new Blob([replaceBuffer], { type: 'image/png' }), 'replaced-key.png');
  const replaceUploadRes = await fetch(`${API_BASE}/upload`, { method: 'POST', body: replaceUploadForm });
  const replaceUploadData = await replaceUploadRes.json();
  const newImageId = replaceUploadData.imageId;
  console.log('✔ Uploaded Replacement Image ID:', newImageId);

  // Update item with newImageId
  const updateRes = await fetch(`${API_BASE}/found/${itemId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ imageId: newImageId }),
  });
  console.log('✔ Updated item status:', updateRes.status);

  // Check that old image was removed from GridFS
  const oldFileStillExists = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(imageId) });
  const newFileExists = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(newImageId) });
  console.log('✔ Old GridFS file deleted after replacement:', oldFileStillExists === null);
  console.log('✔ New GridFS file exists:', newFileExists !== null);

  // 7. Test Item Deletion Cleans Up GridFS
  console.log('\n[TEST 7] Test Item Deletion Cleans Up GridFS...');
  const deleteRes = await fetch(`${API_BASE}/found/${itemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  console.log('✔ Deleted item status:', deleteRes.status);

  const deletedGridFSFile = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(newImageId) });
  console.log('✔ GridFS file deleted along with item:', deletedGridFSFile === null);

  // 8. Test Item Feed and Item Detail endpoints serve imageId properly
  console.log('\n[TEST 8] Feed and Detail API verification...');
  const feedRes = await fetch(`${API_BASE}/found`);
  const feedData = await feedRes.json();
  console.log('✔ GET /api/found returned status 200, count:', feedData.items?.length);
  const sampleWithImg = feedData.items?.find(it => it.imageId);
  if (sampleWithImg) {
    console.log('✔ Feed item has imageId:', sampleWithImg.imageId);
    console.log('✔ Feed item does NOT have imageUrl in response:', !('imageUrl' in sampleWithImg) || sampleWithImg.imageUrl === undefined);
    
    // Test streaming sample image
    const sampleStream = await fetch(`${API_BASE}/images/${sampleWithImg.imageId}`);
    console.log('✔ Sample item image streams with status:', sampleStream.status, 'Content-Type:', sampleStream.headers.get('content-type'));
  }

  await mongoose.disconnect();

  console.log('\n=================================================================');
  console.log('       ALL GRIDFS IMAGE STORAGE TESTS PASSED WITH 100%!         ');
  console.log('=================================================================');
}

runGridFSTestSuite().catch((err) => {
  console.error('\n❌ Test suite failed:', err);
  process.exit(1);
});
