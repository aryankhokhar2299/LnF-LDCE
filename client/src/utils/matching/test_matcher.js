import { calculateItemSimilarity, MATCH_THRESHOLD } from './index.js';

console.log('--- TESTING RULE-BASED MATCHING ALGORITHM ---');
console.log('MATCH_THRESHOLD =', MATCH_THRESHOLD);

// Case 1: High Match (>70%) - Target ~85-95%
const lostCasio = {
  id: 'lost-test-1',
  title: 'Casio Scientific Calculator fx-991CW',
  category: 'Electronics',
  brand: 'Casio',
  model: 'fx-991CW',
  color: 'White & Black',
  location: 'Classroom',
  subLocation: 'Room 204, Mechanical Block',
  uniqueMarks: 'tiny barcode sticker on battery cover',
  description: 'Left in Room 204 after morning mathematics lecture.'
};

const foundCasio = {
  id: 'item-2',
  title: 'Casio Scientific Calculator fx-991CW',
  category: 'Electronics',
  brand: 'Casio',
  model: 'ClassWiz fx-991CW',
  color: 'White & Black',
  location: 'Classroom',
  subLocation: 'Room 204, Mechanical Block',
  uniqueMarks: 'tiny barcode sticker on the battery cover',
  description: 'Black Casio ClassWiz calculator with white sliding cover. Left on row 4 corner desk after Maths morning lecture.'
};

const highMatch = calculateItemSimilarity(lostCasio, foundCasio);
console.log('\n[Case 1: High Match]');
console.log('Score:', highMatch.score, `(${highMatch.percentage}%)`);
console.log('Exceeds 70% threshold?', highMatch.isMatch);
console.log('Matched Fields:', highMatch.matchedFields);

// Case 2: Around 70% (e.g. 70-74%) - Same category, name, brand, color, but completely different location, marks, and description
const lostAround70 = {
  id: 'lost-test-around',
  title: 'boAt Airdopes 141 ANC',
  category: 'Electronics',
  brand: 'boAt',
  color: 'Matte Black',
  location: 'Main Gate',
  subLocation: 'Security Cabin',
  uniqueMarks: 'no distinct marks',
  description: 'Lost on Monday morning while entering campus.'
};

const foundAround70 = {
  id: 'found-test-around',
  title: 'boAt Airdopes 141 ANC',
  category: 'Electronics',
  brand: 'boAt',
  color: 'Matte Black',
  location: 'Mechanical Workshop & Dept',
  subLocation: 'Foundry section',
  uniqueMarks: '',
  description: 'Found unattended on tool bench.'
};

const aroundMatch = calculateItemSimilarity(lostAround70, foundAround70);
console.log('\n[Case 2: Around 70% (Exact Boundary Test)]');
console.log('Score:', aroundMatch.score, `(${aroundMatch.percentage}%)`);
console.log('Exceeds 70% threshold?', aroundMatch.isMatch);
console.log('Matched Fields:', aroundMatch.matchedFields);

// Case 3: Low Match (<70%) - Target ~30-50%
const lostAirPods = {
  id: 'lost-test-3',
  title: 'Apple AirPods Pro 2',
  category: 'Electronics',
  brand: 'Apple',
  color: 'White',
  location: 'Canteen',
  subLocation: 'Corner dining table near Nescafe',
  uniqueMarks: 'engraved initials AP on case',
  description: 'White wireless earphone case lost during lunch time.'
};

const lowMatch = calculateItemSimilarity(lostAirPods, foundAround70);
console.log('\n[Case 3: Low Match (<70%)]');
console.log('Score:', lowMatch.score, `(${lowMatch.percentage}%)`);
console.log('Exceeds 70% threshold?', lowMatch.isMatch);
console.log('Matched Fields:', lowMatch.matchedFields);

// Case 4: Completely Different Category
const lostBook = {
  id: 'lost-test-4',
  title: 'Data Structures and Algorithms Textbook',
  category: 'Books',
  brand: 'Pearson',
  color: 'Blue',
  location: 'Computer Engineering Block',
  subLocation: 'Lab 3',
  description: 'Textbook with notes inside.'
};

const differentCategory = calculateItemSimilarity(lostBook, foundAround70);
console.log('\n[Case 4: Category Incompatibility]');
console.log('Score:', differentCategory.score, `(${differentCategory.percentage}%)`);
console.log('Exceeds 70% threshold?', differentCategory.isMatch);
console.log('Matched Fields:', differentCategory.matchedFields);
