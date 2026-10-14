import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowUpDown, 
  ArrowUp, 
  ArrowDown,
  ShieldCheck,
  Award,
  LogIn
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { PointsCard } from '../components/leaderboard/PointsCard';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api';
import { 
  INITIAL_LEADERBOARD_USERS, 
  sortLeaderboard, 
  getReputationTier,
  POINT_RULES
} from '../services/pointsService';

export const LeaderboardPage = () => {
  const { user: authUser, isAuthenticated } = useAuth();
  const [profileData, setProfileData] = useState(null);

  // Sorting state: 'rank' | 'user' | 'itemsHelped' | 'points'
  const [sortBy, setSortBy] = useState('points');
  const [sortDirection, setSortDirection] = useState('desc');
  // Role Filter state: 'all' | 'faculty' | 'students' | 'security'
  const [roleFilter, setRoleFilter] = useState('all');

  // Fetch authenticated user's profile and database statistics
  useEffect(() => {
    let isMounted = true;

    const loadProfile = () => {
      if (isAuthenticated) {
        authApi.getProfile()
          .then((res) => {
            if (isMounted && res.success && res.profile) {
              setProfileData(res.profile);
            }
          })
          .catch((err) => {
            console.warn('[LeaderboardPage] Could not fetch profile data:', err);
          });
      } else {
        setProfileData(null);
      }
    };

    loadProfile();

    window.addEventListener('focus', loadProfile);
    window.addEventListener('auth:login', loadProfile);

    const interval = setInterval(loadProfile, 8000);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('focus', loadProfile);
      window.removeEventListener('auth:login', loadProfile);
    };
  }, [isAuthenticated]);

  // Handle column header click for sorting
  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDirection(column === 'user' ? 'asc' : 'desc');
    }
  };

  // Derive effective logged-in user with live database statistics
  const effectiveUser = useMemo(() => {
    if (!isAuthenticated || !authUser) return null;
    const stats = profileData?.stats;
    const userData = profileData?.user || authUser;
    const points = stats?.points ?? authUser.points ?? 0;
    const itemsReturned = stats?.itemsReturned ?? authUser.itemsReturned ?? 0;
    const itemsFound = stats?.itemsFound ?? authUser.itemsReported ?? 0;
    const reputation = stats?.reputation || getReputationTier(points).title;

    return {
      id: userData.id || userData._id || authUser.id || authUser._id,
      name: userData.name || authUser.name || 'You',
      email: userData.email || authUser.email,
      role: userData.role || authUser.role,
      department: userData.department || authUser.department || 'General Engineering',
      points,
      itemsReturned,
      itemsFound,
      peopleHelped: itemsReturned,
      reputation,
    };
  }, [isAuthenticated, authUser, profileData]);

  // Sorted leaderboard data
  const sortedUsers = useMemo(() => {
    let list = [...INITIAL_LEADERBOARD_USERS];
    if (effectiveUser) {
      const existsIndex = list.findIndex(
        (u) =>
          u.id === effectiveUser.id ||
          (effectiveUser.email && u.email === effectiveUser.email)
      );
      const userEntry = {
        id: effectiveUser.id || 'current-user',
        name: effectiveUser.name ? `${effectiveUser.name} (You)` : 'You',
        role: effectiveUser.role === 'staff' ? 'Staff' : 'Student',
        department: effectiveUser.department,
        itemsHelped: effectiveUser.itemsReturned || 0,
        itemsFound: effectiveUser.itemsFound || 0,
        itemsReturned: effectiveUser.itemsReturned || 0,
        peopleHelped: effectiveUser.peopleHelped || 0,
        points: effectiveUser.points || 0,
        isSecurity: effectiveUser.role === 'security',
        isFaculty:
          effectiveUser.role === 'staff' ||
          (effectiveUser.name &&
            (effectiveUser.name.startsWith('Prof.') || effectiveUser.name.startsWith('Dr.'))),
        isCurrentUser: true,
      };

      if (existsIndex >= 0) {
        list[existsIndex] = { ...list[existsIndex], ...userEntry };
      } else {
        list.push(userEntry);
      }
    }
    return sortLeaderboard(list, sortBy, sortDirection);
  }, [effectiveUser, sortBy, sortDirection]);

  // Filtered by role/category (All, Faculty, Students, Security)
  const filteredUsers = useMemo(() => {
    if (roleFilter === 'faculty') {
      return sortedUsers.filter((u) => u.isFaculty || u.isStaff || u.role === 'Faculty' || u.role === 'Staff');
    }
    if (roleFilter === 'students') {
      return sortedUsers.filter((u) => !u.isFaculty && !u.isStaff && !u.isSecurity && u.role !== 'Faculty' && u.role !== 'Staff');
    }
    if (roleFilter === 'security') {
      return sortedUsers.filter((u) => u.isSecurity);
    }
    return sortedUsers;
  }, [sortedUsers, roleFilter]);

  // Compute live rank for the currently authenticated user
  const currentUserRank = useMemo(() => {
    if (!effectiveUser) return null;
    const found = sortedUsers.find(
      (u) =>
        u.isCurrentUser ||
        u.id === effectiveUser.id ||
        (effectiveUser.email && u.email === effectiveUser.email)
    );
    return found ? found.rank : sortedUsers.length;
  }, [effectiveUser, sortedUsers]);

  const getSortIcon = (column) => {
    if (sortBy !== column) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-300 opacity-60 ml-1 inline-block" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-ldce-900 ml-1 inline-block" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-ldce-900 ml-1 inline-block" />
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Page Title & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
              Campus Honor Roll
            </span>
            <span className="text-xs text-slate-500">
              L.D. College of Engineering, Ahmedabad
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Community Leaderboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Recognizing LDCE students and staff who uphold campus integrity through verified item returns and custodian stewardship.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <Badge variant="primary" size="md">
            Academic Term 2026–27
          </Badge>
        </div>
      </div>

      {/* Community Service Portfolio Section: User Specific or Login-Required */}
      {effectiveUser ? (
        <PointsCard
          id="user-points-card"
          yourPoints={effectiveUser.points}
          itemsFound={effectiveUser.itemsFound}
          itemsReturned={effectiveUser.itemsReturned}
          peopleHelped={effectiveUser.peopleHelped}
          reputation={effectiveUser.reputation}
          rank={currentUserRank}
          userName={effectiveUser.name}
        />
      ) : (
        <Card className="border border-slate-200 shadow-card overflow-hidden bg-white">
          <div className="bg-slate-900 text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-md bg-white/10 flex items-center justify-center text-white shrink-0">
                <Award className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                  Community Service Portfolio
                </h3>
                <p className="text-xs text-slate-300">
                  Track your personal campus returns, points, and leaderboard standings
                </p>
              </div>
            </div>

            <Link to="/login">
              <Button
                variant="primary"
                size="sm"
                className="bg-ldce-700 hover:bg-ldce-800 text-white font-medium flex items-center gap-1.5 shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login to View Your Points</span>
              </Button>
            </Link>
          </div>

          <CardContent className="p-4 sm:p-5 bg-slate-50/70 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Personal Contribution Tracking
                </p>
                <p className="text-xs text-slate-500 mt-0.5 max-w-xl">
                  Log in to your LDCE account to view your earned points, verified item returns, community reputation tier, and your real-time campus rank.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link to="/login">
                <Button variant="secondary" size="sm" className="text-xs">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outline" size="sm" className="text-xs">
                  Register
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Workflow Explanation Banner (Confirmed Return Workflow) */}
      <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Verified Return Workflow Policy</span>
          </div>
          <p className="text-slate-600 leading-relaxed max-w-2xl">
            Points are exclusively credited when the registered owner formally verifies handover receipt through the portal or campus security desk. This ensures accurate and tamper-proof reputation.
          </p>
        </div>

        <div className="flex items-center gap-4 text-slate-600 shrink-0 font-medium">
          <div>
            Verified Return: <strong className="text-slate-900">+{POINT_RULES.VERIFIED_RETURN} pts</strong>
          </div>
          <div className="hidden sm:block text-slate-300">•</div>
          <div>
            Safe Custody: <strong className="text-slate-900">+{POINT_RULES.SAFE_CUSTODY_HANDOVER} pts</strong>
          </div>
        </div>
      </div>

      {/* Leaderboard Table Card */}
      <Card className="border border-slate-200 shadow-subtle overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Campus Rankings
            </h2>
            <p className="text-xs text-slate-500">
              Click any column heading to sort entries.
            </p>
          </div>

          {/* Role Filter Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold self-start sm:self-auto">
            <button
              onClick={() => setRoleFilter('all')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                roleFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({sortedUsers.length})
            </button>
            <button
              onClick={() => setRoleFilter('faculty')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                roleFilter === 'faculty'
                  ? 'bg-white text-blue-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Faculty & Staff
            </button>
            <button
              onClick={() => setRoleFilter('students')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                roleFilter === 'students'
                  ? 'bg-white text-slate-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Students
            </button>
            <button
              onClick={() => setRoleFilter('security')}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                roleFilter === 'security'
                  ? 'bg-white text-emerald-900 shadow-2xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Security
            </button>
          </div>
        </div>

        {/* Responsive Table Container */}
        <div className="overflow-x-auto">
          <table id="leaderboard-table" className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-slate-600 font-semibold uppercase tracking-wider text-[11px] select-none">
                {/* Column 1: Rank */}
                <th
                  id="sort-col-rank"
                  onClick={() => handleSort('rank')}
                  className="py-3 px-4 w-20 text-center cursor-pointer hover:bg-slate-100 transition-colors"
                  title="Sort by Rank"
                >
                  <div className="inline-flex items-center justify-center">
                    <span>Rank</span>
                    {getSortIcon('rank')}
                  </div>
                </th>

                {/* Column 2: User */}
                <th
                  id="sort-col-user"
                  onClick={() => handleSort('user')}
                  className="py-3 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                  title="Sort by Name"
                >
                  <div className="inline-flex items-center">
                    <span>User</span>
                    {getSortIcon('user')}
                  </div>
                </th>

                {/* Column 3: Items Helped */}
                <th
                  id="sort-col-itemsHelped"
                  onClick={() => handleSort('itemsHelped')}
                  className="py-3 px-4 text-center cursor-pointer hover:bg-slate-100 transition-colors"
                  title="Sort by Items Helped"
                >
                  <div className="inline-flex items-center justify-center">
                    <span>Items Helped</span>
                    {getSortIcon('itemsHelped')}
                  </div>
                </th>

                {/* Column 4: Points */}
                <th
                  id="sort-col-points"
                  onClick={() => handleSort('points')}
                  className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 transition-colors"
                  title="Sort by Points"
                >
                  <div className="inline-flex items-center justify-end">
                    <span>Points</span>
                    {getSortIcon('points')}
                  </div>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500">
                    <div className="max-w-xs mx-auto space-y-1.5">
                      <p className="text-sm font-semibold text-slate-700">No community activity yet</p>
                      <p className="text-xs text-slate-400">
                        No members found under this category.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((entry) => {
                const isTopThree = entry.rank <= 3 && sortBy === 'points' && sortDirection === 'desc';

                return (
                  <tr
                    key={entry.id}
                    id={`leaderboard-row-${entry.id}`}
                    className={`transition-colors ${
                      entry.isCurrentUser
                        ? 'bg-ldce-50/60 font-medium border-l-4 border-l-ldce-800'
                        : 'hover:bg-slate-50/80 border-l-4 border-l-transparent'
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3.5 px-4 text-center">
                      {isTopThree ? (
                        <span
                          className={`w-6 h-6 rounded-full font-bold inline-flex items-center justify-center text-xs shadow-2xs ${
                            entry.rank === 1
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : entry.rank === 2
                              ? 'bg-slate-200 text-slate-700 border border-slate-300'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {entry.rank}
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium">
                          #{entry.rank}
                        </span>
                      )}
                    </td>

                    {/* User */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-3">
                        <Avatar name={entry.name} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-900 truncate">
                              {entry.name}
                            </span>
                            {entry.isCurrentUser && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 bg-ldce-800 text-white rounded">
                                You
                              </span>
                            )}
                            {entry.isFaculty && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 bg-blue-50 text-blue-800 border border-blue-200 rounded">
                                Faculty
                              </span>
                            )}
                            {entry.isStaff && !entry.isFaculty && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 bg-purple-50 text-purple-800 border border-purple-200 rounded">
                                Staff
                              </span>
                            )}
                            {entry.isSecurity && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                                Official Custodian
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span className="truncate">{entry.department}</span>
                            {entry.designation && (
                              <>
                                <span className="text-slate-300">•</span>
                                <span className="text-slate-600 font-medium truncate">{entry.designation}</span>
                              </>
                            )}
                            <span className="text-slate-300">•</span>
                            <span className="font-medium text-slate-600">{entry.reputationTier}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Items Helped */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-bold text-slate-800 text-sm">
                        {entry.itemsHelped}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        returns
                      </span>
                    </td>

                    {/* Points */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-extrabold text-ldce-950 text-base">
                        {entry.points}
                      </span>
                      <span className="text-slate-400 text-[10px] ml-1 font-medium">
                        pts
                      </span>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default LeaderboardPage;
