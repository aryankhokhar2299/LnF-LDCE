import User from '../models/User.js';
import FoundItem from '../models/FoundItem.js';
import LostItem from '../models/LostItem.js';

export const seedInitialData = async () => {
  try {
    const foundCount = await FoundItem.countDocuments();
    const lostCount = await LostItem.countDocuments();

    if (foundCount > 0 && lostCount > 0) {
      return;
    }

    // Ensure a default LDCE student user exists for seeding
    let seedUser = await User.findOne({ email: 'harshil.ce@ldce.ac.in' });
    if (!seedUser) {
      seedUser = await User.create({
        name: 'Harshil Shah',
        email: 'harshil.ce@ldce.ac.in',
        password: 'Password@123',
        role: 'student',
        enrollmentNumber: '210280107001',
        department: 'Computer Engineering',
        points: 120,
        reputationTier: 'Campus Champion',
        itemsFound: 3,
        itemsReturned: 2,
        itemsReported: 1,
      });
    }

    if (foundCount === 0) {
      const initialFound = [
        {
          title: 'Boat Airdopes Wireless Earbuds (Black Case)',
          category: 'Electronics',
          brand: 'boAt',
          model: 'Airdopes 141 ANC',
          color: 'Matte Black',
          condition: 'Good — right earbud inside case, minor casing scuffs',
          location: 'Computer Engineering Block',
          subLocation: 'Lab 3, 2nd Floor bench',
          dateFound: new Date(),
          description: 'Black charging case with right earbud inside. Found under the CPU desk in Lab 3 after Operating Systems practical batch.',
          custodyLocation: 'Department Office with Lab Assistant Mr. Trivedi',
          imageId: null,
          tags: ['boat', 'bluetooth', 'earbuds', 'audio'],
          foundBy: seedUser._id,
          status: 'active',
        },
        {
          title: 'Casio Scientific Calculator fx-991CW',
          category: 'Electronics',
          brand: 'Casio',
          model: 'ClassWiz fx-991CW',
          color: 'White & Black',
          condition: 'Like New — screen intact, slide cover included',
          location: 'Classroom',
          subLocation: 'Room 204, Mechanical Block',
          dateFound: new Date(),
          description: 'Black Casio ClassWiz calculator with white sliding cover. Left on row 4 corner desk after Maths morning lecture.',
          custodyLocation: 'Handed over to Room 204 Class Representative',
          imageId: null,
          tags: ['casio', 'calculator', 'maths'],
          foundBy: seedUser._id,
          status: 'active',
        },
        {
          title: 'LDCE Student Identity Card & Library Smart Card',
          category: 'ID Cards & Documents',
          brand: 'GTU / LDCE Official',
          model: 'Smart Chip RFID Card',
          color: 'Blue Lanyard / White Card',
          condition: 'Good — photo and student enrollment clear',
          location: 'Library',
          subLocation: 'Central Library, 1st Floor Reading Hall',
          dateFound: new Date(Date.now() - 24 * 60 * 60 * 1000),
          description: 'Blue LDCE college lanyard with GTU ID card belonging to a 4th Semester Civil Engineering student.',
          custodyLocation: 'Central Library Circulation & Inward Desk',
          imageId: null,
          tags: ['id card', 'id', 'library pass'],
          foundBy: seedUser._id,
          status: 'active',
        },
        {
          title: 'Higher Engineering Mathematics (B.S. Grewal)',
          category: 'Books & Stationery',
          brand: 'Khanna Publishers',
          model: '44th Edition',
          color: 'Brown Binding / Yellow Cover',
          condition: 'Fair — binding intact, pencil notes on first 2 chapters',
          location: 'Canteen',
          subLocation: 'Corner dining table near Nescafe',
          dateFound: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          description: 'Standard hardcover textbook with brown craft paper binding. Name partially written on index page in blue ink.',
          custodyLocation: 'Canteen Counter Manager Desk',
          imageId: null,
          tags: ['textbook', 'maths', 'book', 'grewal'],
          foundBy: seedUser._id,
          status: 'active',
        },
        {
          title: 'Set of Bike Keys with LDCE Rubber Keychain',
          category: 'Keys',
          brand: 'Honda',
          model: 'Activa 6G Key',
          color: 'Silver Key / Blue Fob',
          condition: 'Good — 2 vehicle keys + 1 brass padlock key',
          location: 'Parking Area',
          subLocation: 'Two-Wheeler Stand near Gate No. 2',
          dateFound: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
          description: 'Two Honda keys and a small brass locker key attached to a blue L.D. College of Engineering souvenir keychain.',
          custodyLocation: 'Security Gate No. 2 Cabin',
          imageId: null,
          tags: ['keys', 'bike keys', 'honda'],
          foundBy: seedUser._id,
          status: 'active',
        }
      ];

      await FoundItem.insertMany(initialFound);
      console.log(`[LnF LDCE Seeder] Seeded ${initialFound.length} initial found items.`);
    }

    if (lostCount === 0) {
      const initialLost = [
        {
          title: 'Casio Scientific Calculator fx-991ES Plus (2nd Gen)',
          category: 'Electronics',
          brand: 'Casio',
          model: 'fx-991ES Plus 2nd Edition',
          color: 'Silver & Blue',
          location: 'Workshop',
          subLocation: 'Machine Shop Bench 4',
          dateLost: new Date(Date.now() - 24 * 60 * 60 * 1000),
          timeLost: '14:30',
          uniqueMarks: 'Red dot nail paint mark on the back cover near battery screw',
          description: 'Accidentally left behind during Workshop technology practical. Slide cover has my initials "RP" scratched lightly inside.',
          additionalInfo: 'Needed urgently for upcoming mid-semester examinations.',
          contactPreference: 'portal-chat',
          imageId: null,
          reportedBy: seedUser._id,
          status: 'active',
        },
        {
          title: 'Lenovo 65W USB-C Laptop Charger',
          category: 'Electronics',
          brand: 'Lenovo',
          model: 'ADLX65YLC3A Standard Type-C',
          color: 'Charcoal Black',
          location: 'Computer Engineering Block',
          subLocation: 'Seminar Hall, Ground Floor',
          dateLost: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          timeLost: '11:00',
          uniqueMarks: 'Wrapped with small blue tape near pin',
          description: 'Left plugged into the wall socket next to the projector podium after department tech seminar.',
          additionalInfo: 'Can verify with serial number.',
          contactPreference: 'portal-chat',
          imageId: null,
          reportedBy: seedUser._id,
          status: 'active',
        }
      ];

      await LostItem.insertMany(initialLost);
      console.log(`[LnF LDCE Seeder] Seeded ${initialLost.length} initial lost items.`);
    }
  } catch (error) {
    console.error('[LnF LDCE Seeder] Seeding error:', error.message);
  }
};

export default seedInitialData;
