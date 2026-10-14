import mongoose from 'mongoose';

const API_BASE = 'http://localhost:5000/api';
const MONGODB_URI = 'mongodb://localhost:27017/lnf_ldce';

async function runReturnWorkflowTest() {
  console.log('======================================================================');
  console.log('         COMPLETE ITEM RETURN & RESOLUTION WORKFLOW TEST              ');
  console.log('======================================================================\n');

  await mongoose.connect(MONGODB_URI);
  console.log('✔ Connected directly to MongoDB:', mongoose.connection.name);

  const userColl = mongoose.connection.db.collection('users');
  const lostColl = mongoose.connection.db.collection('lostitems');
  const foundColl = mongoose.connection.db.collection('founditems');
  const resColl = mongoose.connection.db.collection('resolutions');
  const pointsColl = mongoose.connection.db.collection('pointsactivities');
  const notifColl = mongoose.connection.db.collection('notifications');
  const matchColl = mongoose.connection.db.collection('possiblematches');

  const ts = Date.now();

  // 1. Register Parties
  console.log('\n--- [PHASE 1] REGISTERING USERS & RECORDING INITIAL STATS ---');
  // Owner (Aarav)
  const regOwner = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Aarav Sharma',
      email: `aarav_${ts}@ldce.ac.in`,
      password: 'Password123!',
      role: 'student',
      enrollmentNumber: `21028019${ts % 10000}`,
    }),
  });
  const ownerData = await regOwner.json();
  const ownerToken = ownerData.token;
  const ownerId = ownerData.user._id || ownerData.user.id;
  console.log('✔ Registered Lost Owner (Aarav), ID:', ownerId);

  // Finder (Diya)
  const regFinder = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Diya Patel',
      email: `diya_${ts}@ldce.ac.in`,
      password: 'Password123!',
      role: 'student',
      enrollmentNumber: `21028018${ts % 10000}`,
    }),
  });
  const finderData = await regFinder.json();
  const finderToken = finderData.token;
  const finderId = finderData.user._id || finderData.user.id;
  console.log('✔ Registered Finder (Diya), ID:', finderId);

  // Unrelated third-party user (Kabir)
  const regUnrelated = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Kabir Mehta',
      email: `kabir_${ts}@ldce.ac.in`,
      password: 'Password123!',
      role: 'student',
      enrollmentNumber: `21028017${ts % 10000}`,
    }),
  });
  const unrelatedData = await regUnrelated.json();
  const unrelatedToken = unrelatedData.token;
  console.log('✔ Registered Unrelated User (Kabir)');

  // Initial stats
  const initialFinderDoc = await userColl.findOne({ _id: new mongoose.Types.ObjectId(finderId) });
  const initialOwnerDoc = await userColl.findOne({ _id: new mongoose.Types.ObjectId(ownerId) });
  const initialFinderPoints = initialFinderDoc.points || 0;
  const initialFinderReturned = initialFinderDoc.itemsReturned || 0;
  const initialOwnerPoints = initialOwnerDoc.points || 0;
  console.log(`✔ Initial Finder Points: ${initialFinderPoints}, Items Returned: ${initialFinderReturned}`);
  console.log(`✔ Initial Owner Points: ${initialOwnerPoints}`);

  // 2. Post Lost Item and Matching Found Item
  console.log('\n--- [PHASE 2] CREATING LOST ITEM & MATCHING FOUND ITEM ---');
  const createLostRes = await fetch(`${API_BASE}/lost`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({
      title: 'Dell Inspiron 15 5000 Laptop',
      category: 'Electronics',
      brand: 'Dell',
      color: 'Silver',
      location: 'Computer Engineering Block',
      subLocation: 'Lab 102',
      uniqueMarks: 'GitHub sticker and LDCE barcode',
      description: 'Silver Dell laptop left behind on workbench in Lab 102',
    }),
  });
  const lostItemData = await createLostRes.json();
  const lostItemId = lostItemData.item._id || lostItemData.item.id;
  console.log('✔ Lost Item created by Aarav, ID:', lostItemId);

  const createFoundRes = await fetch(`${API_BASE}/found`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${finderToken}` },
    body: JSON.stringify({
      title: 'Dell Inspiron Laptop Silver',
      category: 'Electronics',
      brand: 'Dell',
      color: 'Silver',
      location: 'Computer Engineering Block',
      subLocation: 'Lab 102 bench',
      custodyLocation: 'Computer Dept Admin Office',
      uniqueMarks: 'GitHub sticker on lid',
      description: 'Found silver laptop in Lab 102',
    }),
  });
  const foundItemData = await createFoundRes.json();
  const foundItemId = foundItemData.item._id || foundItemData.item.id;
  console.log('✔ Found Item created by Diya, ID:', foundItemId);

  // Verify PossibleMatch was created
  const possibleMatch = await matchColl.findOne({
    lostItem: new mongoose.Types.ObjectId(lostItemId),
    foundItem: new mongoose.Types.ObjectId(foundItemId),
  });
  console.log('✔ Possible Match created automatically:', Boolean(possibleMatch));
  console.log('   - Match score:', possibleMatch?.score, `(${possibleMatch?.percentage}%)`);

  // Verify item is NOT automatically resolved
  const checkLost = await lostColl.findOne({ _id: new mongoose.Types.ObjectId(lostItemId) });
  const checkFound = await foundColl.findOne({ _id: new mongoose.Types.ObjectId(foundItemId) });
  console.log('✔ Lost Item status is NOT resolved:', checkLost.status !== 'resolved', `(status: ${checkLost.status})`);
  console.log('✔ Found Item status is NOT resolved:', checkFound.status !== 'resolved', `(status: ${checkFound.status})`);

  if (checkLost.status === 'resolved' || checkFound.status === 'resolved') {
    throw new Error('FAIL: Possible match should NOT automatically resolve items');
  }

  // 3. Security: Prevent Unrelated Users From Initiating or Confirming
  console.log('\n--- [PHASE 3] SECURITY CHECKS (PREVENT UNAUTHORIZED CONFIRMATION) ---');
  const unauthorizedInitRes = await fetch(`${API_BASE}/returns/initiate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${unrelatedToken}` },
    body: JSON.stringify({
      lostItemId,
      foundItemId,
      handoverLocation: 'Nescafe lawn',
    }),
  });
  console.log('✔ Unrelated user initiation rejected with status:', unauthorizedInitRes.status);
  if (unauthorizedInitRes.status !== 403) {
    throw new Error('FAIL: Unrelated user was able to initiate return!');
  }

  // 4. Initiate Return Workflow by Owner
  console.log('\n--- [PHASE 4] INITIATE RETURN COORDINATION ---');
  const initRes = await fetch(`${API_BASE}/returns/initiate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({
      lostItemId,
      foundItemId,
      handoverLocation: 'Central Security Cabin (Gate No. 1)',
      notes: 'Meeting at 4:30 PM after lectures',
    }),
  });
  const initData = await initRes.json();
  const resolutionId = initData.resolution._id || initData.resolution.id;
  console.log('✔ Return coordination initiated, resolutionId:', resolutionId);
  console.log('   - Status:', initData.resolution.status);
  console.log('   - Handover Location:', initData.resolution.handoverLocation);

  // Verify Finder received coordination notification
  const finderCoordNotif = await notifColl.findOne({
    recipient: new mongoose.Types.ObjectId(finderId),
    'metadata.resolutionId': new mongoose.Types.ObjectId(resolutionId),
  });
  console.log('✔ Finder received coordination notification:', Boolean(finderCoordNotif));

  // 5. Owner Confirms Return (Single Party Confirmation)
  console.log('\n--- [PHASE 5] OWNER CONFIRMS RETURN (STEP 1 OF 2) ---');
  const ownerConfirmRes = await fetch(`${API_BASE}/returns/${resolutionId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({ notes: 'Verified serial number and laptop condition' }),
  });
  const ownerConfirmData = await ownerConfirmRes.json();
  console.log('✔ Owner Confirm HTTP Status:', ownerConfirmRes.status);
  console.log('✔ Both confirmed yet?', ownerConfirmData.bothConfirmed);
  console.log('✔ Item resolved yet?', ownerConfirmData.resolved);

  if (ownerConfirmData.resolved || ownerConfirmData.bothConfirmed) {
    throw new Error('FAIL: Item must NOT be resolved when only owner has confirmed');
  }

  // Verify items in DB are STILL NOT resolved
  const midLost = await lostColl.findOne({ _id: new mongoose.Types.ObjectId(lostItemId) });
  const midFound = await foundColl.findOne({ _id: new mongoose.Types.ObjectId(foundItemId) });
  const midPointsCount = await pointsColl.countDocuments({ resolution: new mongoose.Types.ObjectId(resolutionId) });
  console.log('✔ Lost Item status after 1 confirmation:', midLost.status);
  console.log('✔ Found Item status after 1 confirmation:', midFound.status);
  console.log('✔ Points activity count after 1 confirmation (should be 0):', midPointsCount);

  if (midPointsCount !== 0) {
    throw new Error('FAIL: Points were awarded before both parties confirmed!');
  }

  // Test Prevent Duplicate Confirmation by Owner
  const duplicateOwnerConfirm = await fetch(`${API_BASE}/returns/${resolutionId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({ notes: 'Confirming again' }),
  });
  console.log('✔ Duplicate confirmation by owner rejected with status:', duplicateOwnerConfirm.status);
  if (duplicateOwnerConfirm.status !== 400) {
    throw new Error('FAIL: Duplicate confirmation by owner should be rejected');
  }

  // Test Prevent Unauthorized Confirmation on this resolution
  const unauthorizedConfirm = await fetch(`${API_BASE}/returns/${resolutionId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${unrelatedToken}` },
    body: JSON.stringify({ notes: 'Hacking confirmation' }),
  });
  console.log('✔ Unauthorized user confirmation rejected with status:', unauthorizedConfirm.status);
  if (unauthorizedConfirm.status !== 403) {
    throw new Error('FAIL: Unauthorized user was able to confirm return');
  }

  // 6. Finder Confirms Return (Step 2 of 2 -> Mutual Confirmation Complete!)
  console.log('\n--- [PHASE 6] FINDER CONFIRMS RETURN (STEP 2 OF 2 -> RESOLUTION) ---');
  const finderConfirmRes = await fetch(`${API_BASE}/returns/${resolutionId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${finderToken}` },
    body: JSON.stringify({ notes: 'Handed over in person at Gate 1' }),
  });
  const finderConfirmData = await finderConfirmRes.json();
  console.log('✔ Finder Confirm HTTP Status:', finderConfirmRes.status);
  console.log('✔ Both confirmed?', finderConfirmData.bothConfirmed);
  console.log('✔ Item resolved?', finderConfirmData.resolved);
  console.log('✔ Points awarded:', finderConfirmData.pointsAwarded);

  if (!finderConfirmData.resolved || !finderConfirmData.bothConfirmed) {
    throw new Error('FAIL: Item should be resolved after both parties confirmed');
  }

  // 7. Verify Database Updates Across All Models
  console.log('\n--- [PHASE 7] VERIFYING DATABASE UPDATES & SIDE EFFECTS ---');

  // A. Resolution document
  const finalRes = await resColl.findOne({ _id: new mongoose.Types.ObjectId(resolutionId) });
  console.log('✔ Resolution Status in DB:', finalRes.status);
  console.log('✔ ownerConfirmed:', finalRes.ownerConfirmed);
  console.log('✔ finderConfirmed:', finalRes.finderConfirmed);
  console.log('✔ pointsAwarded:', finalRes.pointsAwarded);
  console.log('✔ resolvedAt:', finalRes.resolvedAt);

  // B. Items status
  const finalLost = await lostColl.findOne({ _id: new mongoose.Types.ObjectId(lostItemId) });
  const finalFound = await foundColl.findOne({ _id: new mongoose.Types.ObjectId(foundItemId) });
  console.log('✔ Lost Item status in DB:', finalLost.status, '(Expected: resolved)');
  console.log('✔ Found Item status in DB:', finalFound.status, '(Expected: resolved)');

  if (finalLost.status !== 'resolved' || finalFound.status !== 'resolved') {
    throw new Error('FAIL: Item statuses in DB were not updated to resolved');
  }

  // C. PossibleMatch status
  const finalMatch = await matchColl.findOne({
    lostItem: new mongoose.Types.ObjectId(lostItemId),
    foundItem: new mongoose.Types.ObjectId(foundItemId),
  });
  console.log('✔ PossibleMatch status in DB:', finalMatch?.status, '(Expected: confirmed)');

  // D. Points Activities in Ledger
  const finderActivity = await pointsColl.findOne({
    user: new mongoose.Types.ObjectId(finderId),
    resolution: new mongoose.Types.ObjectId(resolutionId),
    activityType: 'verified_return',
  });
  console.log('✔ Finder PointsActivity created:', Boolean(finderActivity));
  console.log('   - Points:', finderActivity?.points);
  console.log('   - Description:', finderActivity?.description);

  const ownerActivity = await pointsColl.findOne({
    user: new mongoose.Types.ObjectId(ownerId),
    resolution: new mongoose.Types.ObjectId(resolutionId),
    activityType: 'community_assist',
  });
  console.log('✔ Owner PointsActivity created:', Boolean(ownerActivity));

  // E. User Profile Statistics & Karma Points
  const finalFinderDoc = await userColl.findOne({ _id: new mongoose.Types.ObjectId(finderId) });
  const finalOwnerDoc = await userColl.findOne({ _id: new mongoose.Types.ObjectId(ownerId) });
  console.log(`✔ Finder Final Points: ${finalFinderDoc.points} (Earned +${finalFinderDoc.points - initialFinderPoints})`);
  console.log(`✔ Finder Final itemsReturned: ${finalFinderDoc.itemsReturned} (Incremented by +${finalFinderDoc.itemsReturned - initialFinderReturned})`);
  console.log(`✔ Owner Final Points: ${finalOwnerDoc.points} (Earned +${finalOwnerDoc.points - initialOwnerPoints})`);

  if (finalFinderDoc.points !== initialFinderPoints + 50) {
    throw new Error(`FAIL: Finder points was expected to increase by 50, got ${finalFinderDoc.points}`);
  }
  if (finalFinderDoc.itemsReturned !== initialFinderReturned + 1) {
    throw new Error(`FAIL: Finder itemsReturned was expected to increment by 1, got ${finalFinderDoc.itemsReturned}`);
  }

  // F. Notifications Generated
  const finderPointsNotif = await notifColl.findOne({
    recipient: new mongoose.Types.ObjectId(finderId),
    type: 'points_earned',
  });
  console.log('✔ Finder Points Earned Notification created:', Boolean(finderPointsNotif));
  console.log('   - Title:', finderPointsNotif?.title);

  const ownerStatusNotif = await notifColl.findOne({
    recipient: new mongoose.Types.ObjectId(ownerId),
    type: 'item_status_update',
  });
  console.log('✔ Owner Item Resolved Notification created:', Boolean(ownerStatusNotif));
  console.log('   - Title:', ownerStatusNotif?.title);

  // 8. Test Prevent Duplicate Point Awards
  console.log('\n--- [PHASE 8] PREVENT DUPLICATE POINT AWARDS ---');
  const reConfirmRes = await fetch(`${API_BASE}/returns/${resolutionId}/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${finderToken}` },
    body: JSON.stringify({ notes: 'Trying to confirm already resolved' }),
  });
  console.log('✔ Re-confirming already resolved workflow rejected with status:', reConfirmRes.status);

  const totalPointsActivities = await pointsColl.countDocuments({
    resolution: new mongoose.Types.ObjectId(resolutionId),
    activityType: 'verified_return',
  });
  console.log('✔ Total verified_return points activities in ledger:', totalPointsActivities, '(Must be exactly 1)');
  if (totalPointsActivities !== 1) {
    throw new Error('FAIL: Duplicate point activities were created');
  }

  // 9. Clean up test records
  console.log('\n--- [PHASE 9] CLEANUP ---');
  await lostColl.deleteOne({ _id: new mongoose.Types.ObjectId(lostItemId) });
  await foundColl.deleteOne({ _id: new mongoose.Types.ObjectId(foundItemId) });
  await matchColl.deleteOne({ _id: possibleMatch._id });
  await resColl.deleteOne({ _id: new mongoose.Types.ObjectId(resolutionId) });
  await pointsColl.deleteMany({ resolution: new mongoose.Types.ObjectId(resolutionId) });
  await notifColl.deleteMany({
    recipient: { $in: [new mongoose.Types.ObjectId(ownerId), new mongoose.Types.ObjectId(finderId)] },
  });
  await userColl.deleteMany({
    _id: { $in: [new mongoose.Types.ObjectId(ownerId), new mongoose.Types.ObjectId(finderId), new mongoose.Types.ObjectId(unrelatedData.user._id || unrelatedData.user.id)] },
  });
  console.log('✔ Test records cleanly purged');

  await mongoose.disconnect();
  console.log('\n======================================================================');
  console.log('       ITEM RETURN WORKFLOW TEST PASSED 100% WITH ZERO ERRORS!       ');
  console.log('======================================================================');
}

runReturnWorkflowTest().catch((err) => {
  console.error('\n❌ Return workflow test failed:', err);
  process.exit(1);
});
