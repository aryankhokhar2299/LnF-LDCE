import mongoose from 'mongoose';
import {
  calculateItemSimilarity,
  MATCH_THRESHOLD,
  MATCH_WEIGHTS,
} from './services/matching/index.js';

const API_BASE = 'http://localhost:5000/api';
const MONGODB_URI = 'mongodb://localhost:27017/lnf_ldce';

async function runMatchingTestSuite() {
  console.log('======================================================================');
  console.log('            BACKEND MATCHING ENGINE TEST SUITE                        ');
  console.log('======================================================================\n');

  console.log(`[CONFIG] MATCH_THRESHOLD = ${MATCH_THRESHOLD}`);
  console.log('[CONFIG] MATCH_WEIGHTS =', JSON.stringify(MATCH_WEIGHTS, null, 2));

  // ------------------------------------------------------------------------
  // PART 1: ALGORITHM UNIT TESTS (STRONG, WEAK, THRESHOLD)
  // ------------------------------------------------------------------------
  console.log('\n--- [TEST 1] STRONG MATCH TEST ---');
  const strongLost = {
    title: 'Casio fx-991EX Scientific Calculator',
    category: 'Electronics',
    brand: 'Casio',
    color: 'Black',
    location: 'Electrical Engineering Block',
    subLocation: 'Room 204',
    uniqueMarks: 'LDCE logo sticker on battery cover',
    description: 'Black scientific calculator left behind on desk in Room 204',
  };

  const strongFound = {
    title: 'Casio fx-991EX Scientific Calculator',
    category: 'Electronics',
    brand: 'Casio',
    color: 'Black',
    location: 'Electrical Engineering Block',
    subLocation: 'Room 204 desk',
    uniqueMarks: 'LDCE sticker on back cover',
    description: 'Found scientific calculator on desk in room 204',
  };

  const strongResult = calculateItemSimilarity(strongLost, strongFound);
  console.log('✔ Strong Match Score:', strongResult.score, `(${strongResult.percentage}%)`);
  console.log('✔ isMatch (>= 0.70):', strongResult.isMatch);
  console.log('✔ Matched Fields:', strongResult.matchedFields);
  console.log('✔ Field Breakdown:', JSON.stringify(strongResult.fieldBreakdown));

  if (!strongResult.isMatch || strongResult.score < 0.80) {
    throw new Error(`Strong match failed: score ${strongResult.score} was expected to be >= 0.80`);
  }
  console.log('>>> STRONG MATCH TEST: PASS');

  console.log('\n--- [TEST 2] WEAK MATCH TEST ---');
  const weakFound = {
    title: 'Milton Stainless Steel Water Bottle',
    category: 'Bags & Bottles',
    brand: 'Milton',
    color: 'Silver',
    location: 'Canteen',
    subLocation: 'Lawn bench',
    uniqueMarks: 'Small dent on bottom',
    description: 'Silver water bottle found near canteen lawn',
  };

  const weakResult = calculateItemSimilarity(strongLost, weakFound);
  console.log('✔ Weak Match Score:', weakResult.score, `(${weakResult.percentage}%)`);
  console.log('✔ isMatch (>= 0.70):', weakResult.isMatch);
  console.log('✔ Matched Fields:', weakResult.matchedFields);

  if (weakResult.isMatch || weakResult.score > 0.35) {
    throw new Error(`Weak match failed: score ${weakResult.score} was expected to be <= 0.35`);
  }
  console.log('>>> WEAK MATCH TEST: PASS');

  console.log('\n--- [TEST 3] THRESHOLD DELINEATION TEST ---');
  // Moderate similarity item: same category & brand, but different location and color
  const moderateFound = {
    title: 'Casio Vintage Digital Watch',
    category: 'Electronics',
    brand: 'Casio',
    color: 'Silver',
    location: 'Mechanical Workshop',
    subLocation: 'Machine shop A',
    uniqueMarks: 'None',
    description: 'Vintage digital watch found in workshop',
  };

  const moderateResult = calculateItemSimilarity(strongLost, moderateFound);
  console.log('✔ Moderate Item Score:', moderateResult.score, `(${moderateResult.percentage}%)`);
  console.log('✔ Default isMatch at 0.70:', moderateResult.isMatch);

  // Test custom threshold
  const customLower = calculateItemSimilarity(strongLost, moderateFound, { threshold: 0.40 });
  const customHigher = calculateItemSimilarity(strongLost, moderateFound, { threshold: 0.90 });
  console.log(`✔ Custom threshold 0.40 -> isMatch: ${customLower.isMatch}`);
  console.log(`✔ Custom threshold 0.90 -> isMatch: ${customHigher.isMatch}`);

  if (!customLower.isMatch || customHigher.isMatch) {
    throw new Error('Threshold configuration delineation test failed');
  }
  console.log('>>> THRESHOLD DELINEATION TEST: PASS');

  // ------------------------------------------------------------------------
  // PART 2: END-TO-END NOTIFICATION & PERSISTENT MATCH RECORD CREATION
  // ------------------------------------------------------------------------
  console.log('\n--- [TEST 4] END-TO-END WORKFLOW & NOTIFICATION CREATION ---');
  await mongoose.connect(MONGODB_URI);
  console.log('✔ Connected directly to MongoDB:', mongoose.connection.name);

  const notifColl = mongoose.connection.db.collection('notifications');
  const matchColl = mongoose.connection.db.collection('possiblematches');
  const lostColl = mongoose.connection.db.collection('lostitems');
  const foundColl = mongoose.connection.db.collection('founditems');

  // 1. Register student who lost an item
  const ts = Date.now();
  const studentEmail = `owner_${ts}@ldce.ac.in`;
  const regOwnerRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Pooja Patel',
      email: studentEmail,
      password: 'Password123!',
      role: 'student',
      enrollmentNumber: `21028019${ts % 10000}`,
    }),
  });
  const ownerData = await regOwnerRes.json();
  const ownerToken = ownerData.token;
  const ownerId = ownerData.user?.id || ownerData.user?._id;
  console.log('✔ Registered Lost-Item Owner (Pooja Patel), ID:', ownerId);

  // 2. Register finder
  const regFinderRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Rohan Shah',
      email: `finder_${ts}@ldce.ac.in`,
      password: 'Password123!',
      role: 'student',
      enrollmentNumber: `21028018${ts % 10000}`,
    }),
  });
  const finderData = await regFinderRes.json();
  const finderToken = finderData.token;
  console.log('✔ Registered Finder (Rohan Shah)');

  // 3. Lost-Item Owner creates a Lost Item report
  const createLostRes = await fetch(`${API_BASE}/lost`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({
      title: 'Titan Fastrack Black Sports Backpack',
      category: 'Bags',
      brand: 'Fastrack',
      color: 'Black',
      location: 'Computer Engineering Block',
      subLocation: 'Software Lab 3',
      description: 'Black backpack containing notebook and USB pen drive',
      uniqueMarks: 'Red zipper ribbon with initials PP',
    }),
  });
  const createdLost = await createLostRes.json();
  const lostItemId = createdLost.item._id || createdLost.item.id;
  console.log('✔ Lost Item created by owner, ID:', lostItemId);

  // 4. Finder posts a matching Found Item
  console.log('\n[TRIGGER] Finder posts a matching Found Item...');
  const createFoundRes = await fetch(`${API_BASE}/found`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${finderToken}` },
    body: JSON.stringify({
      title: 'Fastrack Sports Backpack Black',
      category: 'Bags',
      brand: 'Fastrack',
      color: 'Black',
      location: 'Computer Engineering Block',
      subLocation: 'Software Lab 3 front bench',
      custodyLocation: 'Computer Dept Office',
      description: 'Found black sports backpack left in Software Lab 3',
      uniqueMarks: 'Red ribbon on main zipper',
    }),
  });
  const createdFound = await createFoundRes.json();
  const foundItemId = createdFound.item._id || createdFound.item.id;
  console.log('✔ Found Item created, ID:', foundItemId);
  console.log('✔ Matches returned in creation response:', createdFound.matches?.length || 0);

  // 5. Verify Persistent PossibleMatch record in MongoDB
  const savedMatch = await matchColl.findOne({
    lostItem: new mongoose.Types.ObjectId(lostItemId),
    foundItem: new mongoose.Types.ObjectId(foundItemId),
  });
  console.log('\n✔ PossibleMatch record saved in MongoDB:', Boolean(savedMatch));
  if (savedMatch) {
    console.log('   - Score:', savedMatch.score, `(${savedMatch.percentage}%)`);
    console.log('   - Matched fields:', savedMatch.matchedFields);
    console.log('   - Status:', savedMatch.status);
  } else {
    throw new Error('PossibleMatch record was not created in MongoDB');
  }

  // 6. Verify LostItem status updated to 'possible_match'
  const updatedLostDoc = await lostColl.findOne({ _id: new mongoose.Types.ObjectId(lostItemId) });
  console.log('✔ LostItem status in MongoDB:', updatedLostDoc?.status);
  if (updatedLostDoc?.status !== 'possible_match') {
    throw new Error('LostItem status was not updated to possible_match');
  }

  // 7. Verify Notification created in MongoDB for the Lost-Item Owner
  const notifDoc = await notifColl.findOne({
    recipient: new mongoose.Types.ObjectId(ownerId),
    type: 'possible_match',
  });
  console.log('\n✔ Notification created in MongoDB for Lost-Item Owner:', Boolean(notifDoc));
  if (notifDoc) {
    console.log('   - Title:', notifDoc.title);
    console.log('   - Message:', notifDoc.message);
    console.log('   - Link:', notifDoc.link);
    console.log('   - Read status:', notifDoc.read);
    console.log('   - Metadata match score:', notifDoc.metadata?.percentage, '%');
  } else {
    throw new Error('Notification for lost-item owner was not found in MongoDB');
  }

  // 8. Verify GET /api/notifications returns the notification
  const getNotifsRes = await fetch(`${API_BASE}/notifications`, {
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  const notifsData = await getNotifsRes.json();
  console.log('\n✔ GET /api/notifications HTTP status:', getNotifsRes.status);
  console.log('✔ Total notifications for owner:', notifsData.notifications?.length);
  console.log('✔ Unread count:', notifsData.unreadCount);

  if (!notifsData.notifications || notifsData.notifications.length === 0) {
    throw new Error('Notification API did not return the match notification');
  }

  // 9. Verify Match API endpoint GET /api/matches/lost/:id
  const matchApiRes = await fetch(`${API_BASE}/matches/lost/${lostItemId}`);
  const matchApiData = await matchApiRes.json();
  console.log('✔ GET /api/matches/lost/:id returned matches:', matchApiData.matches?.length);

  // Clean up test documents
  await lostColl.deleteOne({ _id: new mongoose.Types.ObjectId(lostItemId) });
  await foundColl.deleteOne({ _id: new mongoose.Types.ObjectId(foundItemId) });
  await matchColl.deleteOne({ _id: savedMatch._id });
  await notifColl.deleteOne({ _id: notifDoc._id });
  console.log('✔ Cleaned up test records');

  await mongoose.disconnect();

  console.log('\n======================================================================');
  console.log('       ALL MATCHING & NOTIFICATION TESTS PASSED 100%!                ');
  console.log('======================================================================');
}

runMatchingTestSuite().catch((err) => {
  console.error('\n❌ Test suite failed:', err);
  process.exit(1);
});
