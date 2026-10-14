/**
 * Community Points & Reputation Service for LnF LDCE
 * 
 * Centralizes all point calculations, reputation tiers, and leaderboard sorting.
 * 
 * ARCHITECTURAL RULE:
 * Points should eventually be awarded ONLY through confirmed return workflows.
 * Unverified reports or unconfirmed claims do NOT generate return karma.
 */

// Official Point Allocations
export const POINT_RULES = {
  VERIFIED_RETURN: 35,       // Awarded ONLY upon owner confirmation of physical item receipt
  SAFE_CUSTODY_HANDOVER: 15, // Deposited at official location (Gate 1 Security, HOD, Library)
  POST_FOUND_ITEM: 5,        // Submitting an item found notice
  COMMUNITY_ASSIST: 10,      // Assisting in locating or connecting owner
};

// Institutional Reputation Tiers (Academic / Civic tone, NOT gaming ranks)
export const REPUTATION_TIERS = [
  { minPoints: 350, title: 'Campus Guardian', badgeVariant: 'primary', description: 'Exceptional civic service across LDCE campus' },
  { minPoints: 200, title: 'Star Finder', badgeVariant: 'found', description: 'Consistent and reliable community custodian' },
  { minPoints: 100, title: 'Active Contributor', badgeVariant: 'default', description: 'Regularly assists peers and departments' },
  { minPoints: 30, title: 'Helpful Peer', badgeVariant: 'default', description: 'Verified returns to campus colleagues' },
  { minPoints: 0, title: 'Community Member', badgeVariant: 'outline', description: 'Registered member of LDCE LnF portal' },
];

/**
 * Validates if an activity qualifies for confirmed return points.
 * Must have explicit confirmation by the verified owner.
 */
export const canAwardReturnPoints = (workflowState) => {
  if (!workflowState) return false;
  return Boolean(
    workflowState.isConfirmedByOwner === true &&
    (workflowState.status === 'resolved' || workflowState.status === 'returned')
  );
};

/**
 * Calculates reputation tier based on cumulative points.
 */
export const getReputationTier = (points = 0) => {
  const safePoints = Math.max(0, Number(points) || 0);
  for (const tier of REPUTATION_TIERS) {
    if (safePoints >= tier.minPoints) {
      return tier;
    }
  }
  return REPUTATION_TIERS[REPUTATION_TIERS.length - 1];
};

/**
 * Calculates total points from an array of verified activity events.
 */
export const calculatePointsFromActivities = (activities = []) => {
  if (!Array.isArray(activities)) return 0;
  return activities.reduce((sum, act) => {
    if (act.type === 'verified_return' && canAwardReturnPoints(act)) {
      return sum + (act.customPoints || POINT_RULES.VERIFIED_RETURN);
    }
    if (act.type === 'custody_handover') {
      return sum + POINT_RULES.SAFE_CUSTODY_HANDOVER;
    }
    if (act.type === 'found_post') {
      return sum + POINT_RULES.POST_FOUND_ITEM;
    }
    return sum + (Number(act.points) || 0);
  }, 0);
};

/**
 * LDCE Institutional Leaderboard Dataset (Mock data featuring Faculty, Staff & Students)
 */
export const INITIAL_LEADERBOARD_USERS = [
  {
    id: 'ldce-staff-sec-01',
    name: 'Ramsingh Parmar',
    role: 'Security',
    isSecurity: true,
    designation: 'Chief Security Officer',
    department: 'Campus Security (Gate 1)',
    itemsHelped: 5,
    itemsFound: 6,
    itemsReturned: 5,
    peopleHelped: 5,
    points: 280,
  },
  {
    id: 'ldce-fac-01',
    name: 'Prof. Rajesh Sharma',
    role: 'Faculty',
    isFaculty: true,
    designation: 'Professor & HOD',
    department: 'Computer Engineering',
    itemsHelped: 4,
    itemsFound: 4,
    itemsReturned: 4,
    peopleHelped: 4,
    points: 210,
  },
  {
    id: 'ldce-stu-01',
    name: 'Harshil Shah',
    role: 'Student',
    designation: 'B.E. 4th Year',
    department: 'Computer Engineering',
    itemsHelped: 3,
    itemsFound: 4,
    itemsReturned: 3,
    peopleHelped: 3,
    points: 195,
  },
  {
    id: 'ldce-fac-02',
    name: 'Dr. Meera Patel',
    role: 'Faculty',
    isFaculty: true,
    designation: 'Associate Professor',
    department: 'Information Technology',
    itemsHelped: 3,
    itemsFound: 3,
    itemsReturned: 3,
    peopleHelped: 3,
    points: 175,
  },
  {
    id: 'ldce-stu-02',
    name: 'Nidhi Trivedi',
    role: 'Student',
    designation: 'B.E. 3rd Year',
    department: 'Information Technology',
    itemsHelped: 2,
    itemsFound: 3,
    itemsReturned: 2,
    peopleHelped: 2,
    points: 160,
  },
  {
    id: 'ldce-staff-lab-01',
    name: 'Jayesh Trivedi',
    role: 'Staff',
    isStaff: true,
    designation: 'Senior Lab Assistant',
    department: 'Computer Engineering',
    itemsHelped: 2,
    itemsFound: 3,
    itemsReturned: 2,
    peopleHelped: 2,
    points: 145,
  },
  {
    id: 'ldce-fac-03',
    name: 'Prof. K. N. Rao',
    role: 'Faculty',
    isFaculty: true,
    designation: 'Professor',
    department: 'Mechanical Engineering',
    itemsHelped: 2,
    itemsFound: 3,
    itemsReturned: 2,
    peopleHelped: 2,
    points: 130,
  },
  {
    id: 'ldce-fac-04',
    name: 'Dr. Sanjay V. Dave',
    role: 'Faculty',
    isFaculty: true,
    designation: 'Head of Department',
    department: 'Civil Engineering',
    itemsHelped: 2,
    itemsFound: 2,
    itemsReturned: 2,
    peopleHelped: 2,
    points: 105,
  },
  {
    id: 'ldce-fac-05',
    name: 'Prof. Hetal Joshi',
    role: 'Faculty',
    isFaculty: true,
    designation: 'Assistant Professor',
    department: 'Electronics & Communication',
    itemsHelped: 1,
    itemsFound: 2,
    itemsReturned: 1,
    peopleHelped: 1,
    points: 90,
  },
  {
    id: 'ldce-stu-03',
    name: 'Meet Prajapati',
    role: 'Student',
    designation: 'B.E. 3rd Year',
    department: 'Mechanical Engineering',
    itemsHelped: 1,
    itemsFound: 2,
    itemsReturned: 1,
    peopleHelped: 1,
    points: 75,
  },
  {
    id: 'ldce-stu-04',
    name: 'Priya Desai',
    role: 'Student',
    designation: 'B.E. 3rd Year',
    department: 'Civil Engineering',
    itemsHelped: 1,
    itemsFound: 2,
    itemsReturned: 1,
    peopleHelped: 1,
    points: 50,
  },
  {
    id: 'ldce-stu-05',
    name: 'Rohan Joshi',
    role: 'Student',
    designation: 'B.E. 2nd Year',
    department: 'Electrical Engineering',
    itemsHelped: 1,
    itemsFound: 1,
    itemsReturned: 1,
    peopleHelped: 1,
    points: 40,
  },
];

/**
 * Sorts leaderboard items by a specified column and direction.
 * Recalculates consecutive ranks after sorting.
 */
export const sortLeaderboard = (users = [], sortBy = 'points', sortDirection = 'desc') => {
  const sorted = [...users].sort((a, b) => {
    let valA;
    let valB;

    switch (sortBy) {
      case 'points':
        valA = Number(a.points) || 0;
        valB = Number(b.points) || 0;
        break;
      case 'itemsHelped':
        valA = Number(a.itemsHelped) || 0;
        valB = Number(b.itemsHelped) || 0;
        break;
      case 'user':
      case 'name':
        valA = (a.name || '').toLowerCase();
        valB = (b.name || '').toLowerCase();
        return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      case 'rank':
      default:
        valA = Number(a.points) || 0;
        valB = Number(b.points) || 0;
        break;
    }

    if (sortDirection === 'asc') {
      return valA - valB;
    }
    return valB - valA;
  });

  // Attach dynamic rank
  return sorted.map((item, index) => ({
    ...item,
    rank: index + 1,
    reputationTier: getReputationTier(item.points).title
  }));
};

/**
 * Extracts PointsCard metrics for the current user.
 */
export const getCurrentUserPointsSummary = (users = INITIAL_LEADERBOARD_USERS) => {
  const currentUser = users.find((u) => u.isCurrentUser);
  if (!currentUser) {
    const tier = getReputationTier(0);
    return {
      userName: '',
      yourPoints: 0,
      itemsFound: 0,
      itemsReturned: 0,
      peopleHelped: 0,
      reputation: tier.title,
      tierDetails: tier,
      rank: '-',
      totalMembers: users.length
    };
  }
  const tier = getReputationTier(currentUser.points || 0);

  return {
    yourPoints: currentUser.points || 0,
    itemsFound: currentUser.itemsFound || 0,
    itemsReturned: currentUser.itemsReturned || 0,
    peopleHelped: currentUser.peopleHelped || 0,
    reputation: tier.title,
    tierDetails: tier,
    rank: currentUser.rank || 1,
    totalMembers: users.length
  };
};

export default {
  POINT_RULES,
  REPUTATION_TIERS,
  canAwardReturnPoints,
  getReputationTier,
  calculatePointsFromActivities,
  INITIAL_LEADERBOARD_USERS,
  sortLeaderboard,
  getCurrentUserPointsSummary,
};
