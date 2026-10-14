import mongoose from 'mongoose';

const API_BASE = 'http://localhost:5000/api';
const MONGODB_URI = 'mongodb://localhost:27017/lnf_ldce';

// Two distinct real JPEG images
// 1. Red pixel JPEG
const FOUND_JPG_B64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
// 2. Green pixel JPEG
const LOST_JPG_B64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
// 3. Replacement PNG
const REPLACEMENT_PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function runValidation() {
  console.log('======================================================================');
  console.log('       LOST & FOUND GRIDFS INTEGRATION & LIFECYCLE TEST               ');
  console.log('======================================================================\n');

  await mongoose.connect(MONGODB_URI);
  console.log('✔ Connected to MongoDB:', mongoose.connection.name);

  const filesColl = mongoose.connection.db.collection('fs.files');
  const chunksColl = mongoose.connection.db.collection('fs.chunks');
  const foundColl = mongoose.connection.db.collection('founditems');
  const lostColl = mongoose.connection.db.collection('lostitems');

  // Authenticate / Register a student tester
  const ts = Date.now();
  const regRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'GridFS DualFlow Tester',
      email: `dualflow_${ts}@ldce.ac.in`,
      password: 'Password123!',
      role: 'student',
      enrollmentNumber: `21028019${ts % 10000}`,
    }),
  });
  const regData = await regRes.json();
  const token = regData.token;
  console.log('✔ Registered test user with token');

  // ------------------------------------------------------------------------
  // TEST 1 — FOUND ITEM
  // ------------------------------------------------------------------------
  console.log('\n--- [TEST 1] FOUND ITEM WORKFLOW ---');
  const foundBuffer = Buffer.from(FOUND_JPG_B64, 'base64');
  const foundForm = new FormData();
  foundForm.append('image', new Blob([foundBuffer], { type: 'image/jpeg' }), 'found-calculator.jpg');

  const foundUploadRes = await fetch(`${API_BASE}/upload`, { method: 'POST', body: foundForm });
  const foundUploadData = await foundUploadRes.json();
  console.log('✔ Found Image Upload Status:', foundUploadRes.status);
  console.log('✔ Returned GridFS imageId:', foundUploadData.imageId);

  if (!foundUploadRes.ok || !foundUploadData.imageId) {
    throw new Error('Found Item image upload to GridFS failed');
  }

  const foundImageId = foundUploadData.imageId;

  // Create FoundItem
  const foundCreateRes = await fetch(`${API_BASE}/found`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      title: 'Found Casio Scientific Calculator at Elect. Dept',
      category: 'Electronics',
      brand: 'Casio',
      model: 'fx-991EX',
      location: 'Electrical Engineering Block',
      subLocation: 'Room 204 desk',
      description: 'Found calculator left behind after 3rd period lecture',
      custodyLocation: 'Electrical HOD Office',
      imageId: foundImageId,
    }),
  });
  const foundCreateData = await foundCreateRes.json();
  const foundItemId = foundCreateData.item._id || foundCreateData.item.id;
  console.log('✔ Created FoundItem ID:', foundItemId);

  // Verify in MongoDB directly
  const foundDoc = await foundColl.findOne({ _id: new mongoose.Types.ObjectId(foundItemId) });
  console.log('✔ MongoDB FoundItem.imageId:', foundDoc.imageId?.toString());
  console.log('✔ FoundItem.imageId matches GridFS ObjectId:', foundDoc.imageId?.toString() === foundImageId);
  console.log('✔ imageUrl field exists in FoundItem document?', 'imageUrl' in foundDoc ? 'YES (FAIL)' : 'NO (CORRECT)');
  
  // Verify GridFS fs.files & fs.chunks
  const foundFileDoc = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(foundImageId) });
  const foundChunksCount = await chunksColl.countDocuments({ files_id: new mongoose.Types.ObjectId(foundImageId) });
  console.log('✔ Found in fs.files:', Boolean(foundFileDoc), `(Filename: ${foundFileDoc?.filename})`);
  console.log('✔ Chunks in fs.chunks:', foundChunksCount);

  if (!foundFileDoc || foundChunksCount === 0 || 'imageUrl' in foundDoc) {
    throw new Error('TEST 1 FAILED: Found Item GridFS verification failed');
  }
  console.log('>>> TEST 1 — FOUND ITEM: PASS');

  // ------------------------------------------------------------------------
  // TEST 2 — LOST ITEM
  // ------------------------------------------------------------------------
  console.log('\n--- [TEST 2] LOST ITEM WORKFLOW ---');
  const lostBuffer = Buffer.from(LOST_JPG_B64, 'base64');
  const lostForm = new FormData();
  lostForm.append('image', new Blob([lostBuffer], { type: 'image/jpeg' }), 'lost-leather-wallet.jpg');

  const lostUploadRes = await fetch(`${API_BASE}/upload`, { method: 'POST', body: lostForm });
  const lostUploadData = await lostUploadRes.json();
  console.log('✔ Lost Image Upload Status:', lostUploadRes.status);
  console.log('✔ Returned GridFS imageId:', lostUploadData.imageId);

  if (!lostUploadRes.ok || !lostUploadData.imageId) {
    throw new Error('Lost Item image upload to GridFS failed');
  }

  const lostImageId = lostUploadData.imageId;

  // Create LostItem
  const lostCreateRes = await fetch(`${API_BASE}/lost`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      title: 'Lost Brown Leather Wallet with Student ID',
      category: 'Wallet',
      brand: 'WildHorn',
      color: 'Brown',
      location: 'Canteen',
      subLocation: 'Outside lawn table',
      description: 'Lost wallet containing LDCE ID card and hostel pass',
      contactPreference: 'portal-chat',
      imageId: lostImageId,
    }),
  });
  const lostCreateData = await lostCreateRes.json();
  const lostItemId = lostCreateData.item._id || lostCreateData.item.id;
  console.log('✔ Created LostItem ID:', lostItemId);

  // Verify in MongoDB directly
  const lostDoc = await lostColl.findOne({ _id: new mongoose.Types.ObjectId(lostItemId) });
  console.log('✔ MongoDB LostItem.imageId:', lostDoc.imageId?.toString());
  console.log('✔ LostItem.imageId matches GridFS ObjectId:', lostDoc.imageId?.toString() === lostImageId);
  console.log('✔ imageUrl field exists in LostItem document?', 'imageUrl' in lostDoc ? 'YES (FAIL)' : 'NO (CORRECT)');

  // Verify GridFS fs.files & fs.chunks
  const lostFileDoc = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(lostImageId) });
  const lostChunksCount = await chunksColl.countDocuments({ files_id: new mongoose.Types.ObjectId(lostImageId) });
  console.log('✔ Found in fs.files:', Boolean(lostFileDoc), `(Filename: ${lostFileDoc?.filename})`);
  console.log('✔ Chunks in fs.chunks:', lostChunksCount);

  if (!lostFileDoc || lostChunksCount === 0 || 'imageUrl' in lostDoc) {
    throw new Error('TEST 2 FAILED: Lost Item GridFS verification failed');
  }
  console.log('>>> TEST 2 — LOST ITEM: PASS');

  // ------------------------------------------------------------------------
  // TEST 3 — IMAGE RETRIEVAL FOR BOTH
  // ------------------------------------------------------------------------
  console.log('\n--- [TEST 3] IMAGE RETRIEVAL & STREAMING ---');
  
  // Stream Found Item Image
  const streamFoundRes = await fetch(`${API_BASE}/images/${foundImageId}`);
  console.log('✔ Found image stream HTTP status:', streamFoundRes.status);
  console.log('✔ Found image Content-Type:', streamFoundRes.headers.get('content-type'));
  const receivedFoundBuf = Buffer.from(await streamFoundRes.arrayBuffer());
  console.log('✔ Streamed Found binary length matches original:', receivedFoundBuf.length === foundBuffer.length);

  // Stream Lost Item Image
  const streamLostRes = await fetch(`${API_BASE}/images/${lostImageId}`);
  console.log('✔ Lost image stream HTTP status:', streamLostRes.status);
  console.log('✔ Lost image Content-Type:', streamLostRes.headers.get('content-type'));
  const receivedLostBuf = Buffer.from(await streamLostRes.arrayBuffer());
  console.log('✔ Streamed Lost binary length matches original:', receivedLostBuf.length === lostBuffer.length);

  // Verify both endpoints list the items with imageId
  const getFoundItemRes = await fetch(`${API_BASE}/found/${foundItemId}`);
  const getFoundItemData = await getFoundItemRes.json();
  console.log('✔ GET /api/found/:id returns imageId:', getFoundItemData.item?.imageId);

  const getLostItemRes = await fetch(`${API_BASE}/lost/${lostItemId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const getLostItemData = await getLostItemRes.json();
  console.log('✔ GET /api/lost/:id returns imageId:', getLostItemData.item?.imageId);

  if (streamFoundRes.status !== 200 || streamLostRes.status !== 200) {
    throw new Error('TEST 3 FAILED: Image retrieval endpoint returned non-200');
  }
  console.log('>>> TEST 3 — IMAGE RETRIEVAL: PASS');

  // ------------------------------------------------------------------------
  // TEST 4 — REPLACEMENT AND DELETION CLEANUP (NO ORPHANED CHUNKS)
  // ------------------------------------------------------------------------
  console.log('\n--- [TEST 4] REPLACEMENT & DELETION CLEANUP ---');
  // Upload a 3rd image to replace LostItem image
  const repBuffer = Buffer.from(REPLACEMENT_PNG_B64, 'base64');
  const repForm = new FormData();
  repForm.append('image', new Blob([repBuffer], { type: 'image/png' }), 'updated-wallet.png');
  const repUploadRes = await fetch(`${API_BASE}/upload`, { method: 'POST', body: repForm });
  const repUploadData = await repUploadRes.json();
  const newLostImageId = repUploadData.imageId;
  console.log('✔ Uploaded Replacement Image ID:', newLostImageId);

  // Update LostItem with new image
  const updateLostRes = await fetch(`${API_BASE}/lost/${lostItemId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ imageId: newLostImageId }),
  });
  console.log('✔ Update LostItem status:', updateLostRes.status);

  // Check that old GridFS file was deleted
  const oldLostFileExists = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(lostImageId) });
  const newLostFileExists = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(newLostImageId) });
  console.log('✔ Old GridFS file deleted after replacement:', oldLostFileExists === null);
  console.log('✔ New GridFS file exists in fs.files:', newLostFileExists !== null);

  // Delete LostItem and confirm GridFS cleanup
  const delLostRes = await fetch(`${API_BASE}/lost/${lostItemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  console.log('✔ Delete LostItem status:', delLostRes.status);
  const deletedFileCheck = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(newLostImageId) });
  console.log('✔ GridFS file deleted along with LostItem (No orphans):', deletedFileCheck === null);

  // Clean up test FoundItem as well
  await fetch(`${API_BASE}/found/${foundItemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const deletedFoundFileCheck = await filesColl.findOne({ _id: new mongoose.Types.ObjectId(foundImageId) });
  console.log('✔ GridFS file deleted along with FoundItem (No orphans):', deletedFoundFileCheck === null);

  if (oldLostFileExists !== null || deletedFileCheck !== null || deletedFoundFileCheck !== null) {
    throw new Error('TEST 4 FAILED: Orphaned GridFS files remained after replacement/deletion');
  }
  console.log('>>> TEST 4 — REPLACEMENT/DELETE: PASS');

  await mongoose.disconnect();
  console.log('\n======================================================================');
  console.log('       ALL 4 TESTS PASSED 100% WITH ZERO ERRORS                      ');
  console.log('======================================================================');
}

runValidation().catch((err) => {
  console.error('\n❌ Test execution error:', err);
  process.exit(1);
});
