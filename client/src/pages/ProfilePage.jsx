import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Mail, 
  Building2, 
  IdCard, 
  Award, 
  ShieldCheck, 
  PackageCheck, 
  SearchCheck,
  HelpCircle,
  PlusCircle,
  Sparkles,
  Clock,
  ExternalLink,
  Activity,
  FolderOpen,
  LogIn,
  Loader2,
  MapPin
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api';
import { formatDate } from '../utils/formatters';

export const ProfilePage = () => {
  const toast = useToast();
  const { user: authUser, isAuthenticated, isLoading: authLoading, logout } = useAuth();

  // Active tab state: 'posts' | 'lost' | 'found' | 'activity'
  const [activeTab, setActiveTab] = useState('posts');

  // Real database-backed profile data
  const [profileData, setProfileData] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Fetch authenticated user's profile and calculated statistics from the backend
  const fetchProfile = useCallback(async () => {
    if (!isAuthenticated || !authUser) {
      setProfileData(null);
      setIsLoadingProfile(false);
      return;
    }

    setIsLoadingProfile(true);
    setFetchError(null);

    try {
      const res = await authApi.getProfile();
      if (res.success && res.profile) {
        setProfileData(res.profile);
      }
    } catch (err) {
      console.error('[ProfilePage] Failed to fetch profile:', err);
      if (err.status === 401 || err.message?.includes('Not authorized') || err.message?.includes('401')) {
        logout();
        return;
      }
      setFetchError('Unable to load profile data. Please refresh the page.');
    } finally {
      setIsLoadingProfile(false);
    }
  }, [isAuthenticated, authUser, logout]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Loading state while checking authentication or fetching profile
  if (authLoading || (isAuthenticated && isLoadingProfile && !profileData)) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-ldce-700 mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading your profile...</p>
      </div>
    );
  }

  // LOGGED-OUT STATE: Clean login-required card (NO personal or mock data displayed)
  if (!isAuthenticated || !authUser) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <Card className="text-center p-8 border border-slate-200 shadow-sm bg-white">
          <div className="w-14 h-14 bg-ldce-50 text-ldce-800 rounded-full flex items-center justify-center mx-auto mb-4 border border-ldce-200">
            <LogIn className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Login to View Your Profile
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Please log in to your LDCE account to view your profile, posts, points and activity.
          </p>
          <Link to="/login">
            <Button id="login-required-btn" variant="primary" size="md" className="w-full">
              Login
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  // Authenticated user details strictly from real MongoDB data
  const currentUser = profileData?.user || {
    name: authUser.name,
    email: authUser.email,
    role: authUser.role,
    enrollment: authUser.enrollmentNumber || authUser.enrollment || 'N/A',
    department: authUser.department || (authUser.role === 'staff' ? 'Staff & Administration' : 'General Engineering'),
    semester: authUser.semester || (authUser.role === 'student' ? 'Semester 1' : 'Faculty Member'),
    avatarUrl: authUser.avatarUrl,
  };

  const userStats = profileData?.stats || {
    points: 0,
    reputation: 'Community Member',
    itemsFound: 0,
    itemsReturned: 0,
    lostReports: 0,
    foundPosts: 0,
    totalPosts: 0,
    rank: 1,
    totalMembers: 1,
  };

  const roleTitle = currentUser.role === 'staff'
    ? `${currentUser.department} — Faculty / Staff`
    : `Student — ${currentUser.department}`;

  // Normalize real lost items belonging to authenticated user
  const userLostReports = (profileData?.posts?.lost || []).map((item) => ({
    ...item,
    id: item._id || item.id,
    postType: 'lost',
    status: item.status || 'active',
    date: item.dateLost ? formatDate(item.dateLost) : formatDate(item.createdAt),
    matchesCount: 0,
  }));

  // Normalize real found items belonging to authenticated user
  const userFoundPosts = (profileData?.posts?.found || []).map((item) => ({
    ...item,
    id: item._id || item.id,
    postType: 'found',
    status: item.status || 'active',
    date: item.dateFound ? formatDate(item.dateFound) : formatDate(item.createdAt),
    matchesCount: 0,
  }));

  // Combined real posts
  const allPosts = [...userLostReports, ...userFoundPosts].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  // Real activities array from database
  const activities = profileData?.activities || [];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Session Auth Status Bar */}
      <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 text-xs text-slate-600 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-ldce-700 shrink-0" />
          <span>
            Signed in as <strong>{currentUser.name}</strong> ({currentUser.role.toUpperCase()}).
          </span>
        </div>
        <button
          onClick={() => {
            logout();
            toast.info('Signed out of session');
          }}
          className="text-xs text-slate-500 hover:text-red-700 font-medium transition-colors"
        >
          Sign Out
        </button>
      </div>

      {fetchError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg p-3">
          {fetchError}
        </div>
      )}

      {/* Profile Header Card */}
      <Card className="border border-slate-200 shadow-card bg-white overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {/* Profile Avatar */}
            <div className="relative">
              <Avatar
                name={currentUser.name}
                src={currentUser.avatarUrl}
                size="xl"
                className="ring-4 ring-slate-100 shadow-subtle"
              />
              <span
                className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white"
                title="Verified LDCE Account"
              />
            </div>

            {/* Profile Metadata */}
            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {currentUser.name}
                </h1>
                <Badge variant="primary" dot size="sm">
                  {currentUser.role === 'staff' ? 'Staff / Faculty' : 'Student'}
                </Badge>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {userStats.reputation}
                </span>
              </div>

              <p className="text-xs text-slate-600 font-medium">{roleTitle}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-500 pt-1">
                {currentUser.role === 'student' && (
                  <span className="flex items-center gap-1.5" title="Enrollment Number">
                    <IdCard className="w-3.5 h-3.5 text-slate-400" />
                    {currentUser.enrollment}
                  </span>
                )}
                <span className="flex items-center gap-1.5" title="Official LDCE Email">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {currentUser.email}
                </span>
                <span className="flex items-center gap-1.5" title="Department">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {currentUser.department}
                </span>
              </div>
            </div>

            {/* Quick Action */}
            <Link to="/my-posts">
              <Button variant="secondary" size="sm" iconLeft={FolderOpen}>
                Manage Posts
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Row: Real Points, Items Found, Items Returned, Lost Reports, Found Posts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Metric 1: Points */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Points</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <span className="text-2xl font-bold text-slate-900">{userStats.points}</span>
            <span className="text-[10px] text-slate-400 ml-1">pts</span>
          </div>
          <span className="text-[10px] text-emerald-700 font-medium mt-1">
            #{userStats.rank} in LDCE
          </span>
        </div>

        {/* Metric 2: Items Found */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Items Found</span>
            <SearchCheck className="w-4 h-4 text-slate-700" />
          </div>
          <div>
            <span className="text-2xl font-bold text-slate-900">{userStats.itemsFound}</span>
            <span className="text-[10px] text-slate-400 ml-1">items</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1">Community notices</span>
        </div>

        {/* Metric 3: Items Returned */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Items Returned</span>
            <PackageCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <span className="text-2xl font-bold text-slate-900">{userStats.itemsReturned}</span>
            <span className="text-[10px] text-slate-400 ml-1">verified</span>
          </div>
          <span className="text-[10px] text-emerald-700 font-medium mt-1">Handover confirmed</span>
        </div>

        {/* Metric 4: Lost Reports */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Lost Reports</span>
            <HelpCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div>
            <span className="text-2xl font-bold text-slate-900">{userStats.lostReports}</span>
            <span className="text-[10px] text-slate-400 ml-1">reports</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1">Misplaced notices</span>
        </div>

        {/* Metric 5: Found Posts */}
        <div className="bg-white p-3.5 rounded-lg border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Found Posts</span>
            <PlusCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <span className="text-2xl font-bold text-slate-900">{userStats.foundPosts}</span>
            <span className="text-[10px] text-slate-400 ml-1">posts</span>
          </div>
          <span className="text-[10px] text-slate-500 mt-1">Safe campus custody</span>
        </div>
      </div>

      {/* Tabs Container */}
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <div className="flex items-center space-x-1 border-b border-slate-200 overflow-x-auto">
          <button
            id="profile-tab-posts"
            onClick={() => setActiveTab('posts')}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'posts'
                ? 'border-ldce-900 text-ldce-950 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FolderOpen className="w-4 h-4" />
            <span>Posts ({allPosts.length})</span>
          </button>

          <button
            id="profile-tab-lost"
            onClick={() => setActiveTab('lost')}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'lost'
                ? 'border-ldce-900 text-ldce-950 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-rose-500" />
            <span>Lost Items ({userLostReports.length})</span>
          </button>

          <button
            id="profile-tab-found"
            onClick={() => setActiveTab('found')}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'found'
                ? 'border-ldce-900 text-ldce-950 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <PlusCircle className="w-4 h-4 text-emerald-500" />
            <span>Found Items ({userFoundPosts.length})</span>
          </button>

          <button
            id="profile-tab-activity"
            onClick={() => setActiveTab('activity')}
            className={`pb-3 px-4 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'activity'
                ? 'border-ldce-900 text-ldce-950 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-4 h-4 text-amber-500" />
            <span>Activity ({activities.length})</span>
          </button>
        </div>

        {/* Tab 1: Posts (All) */}
        {activeTab === 'posts' && (
          <div className="space-y-3">
            {allPosts.length > 0 ? (
              allPosts.map((post) => (
                <ProfileItemRow key={post.id} post={post} />
              ))
            ) : (
              <EmptyState
                icon={FolderOpen}
                title="No posts yet"
                description="You haven't submitted any lost inquiries or found item listings."
                actionLabel="Report Lost Item"
                onAction={() => window.location.assign('/lost/new')}
              />
            )}
          </div>
        )}

        {/* Tab 2: Lost Items */}
        {activeTab === 'lost' && (
          <div className="space-y-3">
            {userLostReports.length > 0 ? (
              userLostReports.map((post) => (
                <ProfileItemRow key={post.id} post={post} />
              ))
            ) : (
              <EmptyState
                icon={HelpCircle}
                title="No lost items reported"
                description="If you misplace an item on campus, report it here so peers and security can help."
                actionLabel="Report Lost Item"
                onAction={() => window.location.assign('/lost/new')}
              />
            )}
          </div>
        )}

        {/* Tab 3: Found Items */}
        {activeTab === 'found' && (
          <div className="space-y-3">
            {userFoundPosts.length > 0 ? (
              userFoundPosts.map((post) => (
                <ProfileItemRow key={post.id} post={post} />
              ))
            ) : (
              <EmptyState
                icon={PlusCircle}
                title="No found items posted"
                description="Spot unattended items in classrooms, labs, or parking? Post them to reunite with their owner."
                actionLabel="Post Found Item"
                onAction={() => window.location.assign('/found/new')}
              />
            )}
          </div>
        )}

        {/* Tab 4: Activity (Real Database Activity) */}
        {activeTab === 'activity' && (
          <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-subtle">
            {activities.length > 0 ? (
              activities.map((act) => {
                let Icon = Activity;
                let colorClass = 'text-amber-600 bg-amber-50 border-amber-200';
                if (act.type === 'points') {
                  Icon = Award;
                  colorClass = 'text-amber-600 bg-amber-50 border-amber-200';
                } else if (act.type === 'match') {
                  Icon = Sparkles;
                  colorClass = 'text-violet-600 bg-violet-50 border-violet-200';
                } else if (act.type === 'post') {
                  Icon = PlusCircle;
                  colorClass = 'text-emerald-600 bg-emerald-50 border-emerald-200';
                } else if (act.type === 'custody') {
                  Icon = ShieldCheck;
                  colorClass = 'text-sky-600 bg-sky-50 border-sky-200';
                } else if (act.type === 'lost') {
                  Icon = HelpCircle;
                  colorClass = 'text-rose-600 bg-rose-50 border-rose-200';
                }

                return (
                  <div
                    key={act.id}
                    className="p-4 flex items-start gap-3.5 hover:bg-slate-50/60 transition-colors"
                  >
                    <div className={`p-2 rounded-lg border shrink-0 mt-0.5 ${colorClass}`}>
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <h4 className="text-sm font-semibold text-slate-900 truncate">
                          {act.title}
                        </h4>
                        <span className="text-[11px] text-slate-400 font-medium shrink-0 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(act.time)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {act.desc}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8">
                <EmptyState
                  icon={Activity}
                  title="No activity yet"
                  description="Your posting history, verified returns, and reputation points will appear here."
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Sub-component for individual item row in Profile tabs
const ProfileItemRow = ({ post }) => {
  const isLost = post.postType === 'lost';

  return (
    <Card className="border border-slate-200 shadow-2xs hover:border-slate-300 transition-all bg-white overflow-hidden">
      <div className="p-3.5 sm:p-4 flex items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="w-12 h-12 rounded-md bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
            {post.image ? (
              <img
                src={post.image}
                alt={post.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=200';
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400">
                {isLost ? <HelpCircle className="w-5 h-5" /> : <PlusCircle className="w-5 h-5" />}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                  isLost ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {isLost ? 'Lost' : 'Found'}
              </span>

              <span className="text-[10px] font-semibold text-slate-500 capitalize">
                • {post.status?.replace('_', ' ')}
              </span>

              {post.matchesCount > 0 && post.status !== 'resolved' && (
                <span className="text-[10px] font-bold px-1.5 py-0.2 bg-violet-50 text-violet-700 rounded-full">
                  {post.matchesCount} match{post.matchesCount === 1 ? '' : 'es'}
                </span>
              )}
            </div>

            <h4 className="text-sm font-semibold text-slate-900 truncate">
              {post.title}
            </h4>

            <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{post.location}</span>
              <span className="text-slate-300">•</span>
              <span>{post.date}</span>
            </p>
          </div>
        </div>

        <Link to={`/item/${post.id}`} className="shrink-0">
          <Button variant="ghost" size="sm" iconRight={ExternalLink} className="text-xs">
            View
          </Button>
        </Link>
      </div>
    </Card>
  );
};

export default ProfilePage;
