// scratch/test-api.mjs
const BASE_URL = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('--- STARTING LOST & FOUND API INTEGRATION TESTS ---');

  // 1. Health check
  const health = await request('/health');
  console.log('1. Health check status:', health.status, 'dbStatus:', health.data.database?.status);

  // 2. GET /api/found
  const getFound = await request('/found');
  console.log('2. GET /api/found:', getFound.status, 'count:', getFound.data.count, 'total:', getFound.data.total);

  // 3. GET /api/lost
  const getLost = await request('/lost');
  console.log('3. GET /api/lost:', getLost.status, 'count:', getLost.data.count, 'total:', getLost.data.total);

  // 4. Register User 1 (Owner)
  const ts = Date.now();
  const reg1 = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test Owner',
      email: `owner_${ts}@ldce.ac.in`,
      enrollmentNumber: `210280107${ts % 1000}`,
      password: 'Password123!',
      role: 'student',
    }),
  });
  console.log('4. Register User 1:', reg1.status, 'token received:', !!reg1.data.token);
  const token1 = reg1.data.token;

  // 5. Register User 2 (Intruder for authorization test)
  const reg2 = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test Other',
      email: `other_${ts}@ldce.ac.in`,
      enrollmentNumber: `210280108${ts % 1000}`,
      password: 'Password123!',
      role: 'student',
    }),
  });
  console.log('5. Register User 2:', reg2.status, 'token received:', !!reg2.data.token);
  const token2 = reg2.data.token;

  // 6. Test Unauthenticated POST /api/found -> should fail 401
  const unauthPost = await request('/found', {
    method: 'POST',
    body: JSON.stringify({ title: 'No Auth Item' }),
  });
  console.log('6. Unauth POST /api/found status (expect 401):', unauthPost.status);

  // 7. Create Found Item by User 1
  const createFound = await request('/found', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      title: 'Sony WH-1000XM4 Headphones',
      category: 'Electronics',
      brand: 'Sony',
      model: 'WH-1000XM4',
      color: 'Silver',
      location: 'Library',
      subLocation: '2nd Floor Corner',
      description: 'Found silver over-ear headphones on study table',
      custodyLocation: 'Library Front Desk',
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e',
    }),
  });
  console.log('7. POST /api/found status (expect 201):', createFound.status, 'item title:', createFound.data.item?.title);
  const foundId = createFound.data.item?._id || createFound.data.item?.id;

  // 8. GET /api/found/:id
  const getSingleFound = await request(`/found/${foundId}`);
  console.log('8. GET /api/found/:id status (expect 200):', getSingleFound.status, 'title:', getSingleFound.data.item?.title);

  // 9. Unauthorized PUT /api/found/:id by User 2 -> expect 403 Forbidden
  const unauthorizedPut = await request(`/found/${foundId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token2}` },
    body: JSON.stringify({ title: 'Hacked Title' }),
  });
  console.log('9. User 2 PUT User 1 Found Item status (expect 403):', unauthorizedPut.status);

  // 10. Authorized PUT /api/found/:id by User 1
  const authorizedPut = await request(`/found/${foundId}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({ title: 'Sony WH-1000XM4 Headphones (Updated Cleaned)' }),
  });
  console.log('10. User 1 PUT Found Item status (expect 200):', authorizedPut.status, 'updated title:', authorizedPut.data.item?.title);

  // 11. Create Lost Item by User 1
  const createLost = await request('/lost', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: JSON.stringify({
      title: 'Titan Fastrack Smart Band',
      category: 'Accessories',
      brand: 'Fastrack',
      location: 'Canteen',
      subLocation: 'Juice counter',
      description: 'Black strap smartband lost during lunch break',
      contactPreference: 'portal-chat',
      imageUrl: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d',
    }),
  });
  console.log('11. POST /api/lost status (expect 201):', createLost.status, 'lost item title:', createLost.data.item?.title);
  const lostId = createLost.data.item?._id || createLost.data.item?.id;

  // 12. GET /api/lost/:id
  const getSingleLost = await request(`/lost/${lostId}`);
  console.log('12. GET /api/lost/:id status (expect 200):', getSingleLost.status, 'title:', getSingleLost.data.item?.title);

  // 13. Unauthorized DELETE /api/lost/:id by User 2 -> expect 403 Forbidden
  const unauthorizedDelete = await request(`/lost/${lostId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token2}` },
  });
  console.log('13. User 2 DELETE User 1 Lost Item status (expect 403):', unauthorizedDelete.status);

  // 14. Authorized DELETE /api/lost/:id by User 1
  const authorizedDelete = await request(`/lost/${lostId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token1}` },
  });
  console.log('14. User 1 DELETE Lost Item status (expect 200):', authorizedDelete.status);

  // 15. Search filter test
  const searchResult = await request('/found?search=Sony');
  console.log('15. Search test (?search=Sony):', searchResult.data.items?.map(i => i.title));

  // 16. Category filter test
  const categoryResult = await request('/found?category=Electronics');
  console.log('16. Category test (?category=Electronics): count =', categoryResult.data.count);

  // 17. Location filter test
  const locationResult = await request('/found?location=Library');
  console.log('17. Location test (?location=Library): count =', locationResult.data.count);

  // 18. Date filter test
  const dateResult = await request('/found?dateFilter=today');
  console.log('18. Date filter test (?dateFilter=today): count =', dateResult.data.count);

  // Clean up created found item
  await request(`/found/${foundId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token1}` },
  });
  console.log('Cleaned up test item. ALL BACKEND API TESTS COMPLETED!');
}

runTests().catch(console.error);
