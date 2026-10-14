import fs from 'fs';
import path from 'path';

const API_BASE = 'http://localhost:5000/api';

async function testUpload() {
  console.log('--- TESTING STORAGE SERVICE API ---');

  // 1. Valid Image Upload (JPEG/PNG)
  const validBuffer = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );

  const form = new FormData();
  form.append('image', new Blob([validBuffer], { type: 'image/png' }), 'test-sample.png');

  const uploadRes = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: form,
  });

  const uploadData = await uploadRes.json();
  console.log('1. Valid upload status (expect 200):', uploadRes.status, 'URL:', uploadData.url);

  // 2. Fetch the returned URL directly to verify image accessibility
  if (uploadData.url) {
    const fetchImgRes = await fetch(uploadData.url);
    console.log('2. Access uploaded image URL status (expect 200):', fetchImgRes.status, 'Content-Type:', fetchImgRes.headers.get('content-type'));
  }

  // 3. Invalid File Type (PDF or text file)
  const invalidForm = new FormData();
  invalidForm.append('image', new Blob(['Not an image binary'], { type: 'text/plain' }), 'notes.txt');

  const invalidRes = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: invalidForm,
  });

  const invalidData = await invalidRes.json();
  console.log('3. Invalid type status (expect 400):', invalidRes.status, 'Message:', invalidData.message);

  // 4. Oversized File (> 5MB)
  const oversizedBuffer = Buffer.alloc(6 * 1024 * 1024, 0); // 6MB
  const oversizedForm = new FormData();
  oversizedForm.append('image', new Blob([oversizedBuffer], { type: 'image/jpeg' }), 'large.jpg');

  const oversizedRes = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: oversizedForm,
  });

  const oversizedData = await oversizedRes.json();
  console.log('4. Oversized upload status (expect 400):', oversizedRes.status, 'Message:', oversizedData.message);

  // 5. No file uploaded
  const emptyForm = new FormData();
  const emptyRes = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: emptyForm,
  });
  const emptyData = await emptyRes.json();
  console.log('5. Missing file status (expect 400):', emptyRes.status, 'Message:', emptyData.message);

  console.log('--- STORAGE SERVICE API VERIFICATION COMPLETE ---');
}

testUpload().catch(console.error);
