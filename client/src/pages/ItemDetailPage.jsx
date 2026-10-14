import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  ShieldCheck, 
  Share2, 
  MessageSquare, 
  Building2, 
  AlertCircle,
  PackageSearch,
  CheckCircle2,
  X,
  Send,
  Sparkles,
  Loader2
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import CategoryBadge from '../components/feed/CategoryBadge';
import { useItems } from '../hooks/useItems';
import { useToast } from '../hooks/useToast';
import { itemsApi, matchesApi } from '../services/api';
import PossibleMatchCard from '../components/matching/PossibleMatchCard';

export const ItemDetailPage = () => {
  const { id } = useParams();
  const toast = useToast();
  const { getItemById, getLostItemById } = useItems();

  const [imageError, setImageError] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [contactMessage, setContactMessage] = useState('');
  const [reportReason, setReportReason] = useState('');

  const [item, setItem] = useState(() => getItemById(id) || (getLostItemById && getLostItemById(id)) || null);
  const [isLoadingItem, setIsLoadingItem] = useState(!item);
  const [candidateMatches, setCandidateMatches] = useState([]);
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadItemAndMatches = async () => {
      let currentItem = getItemById(id) || (getLostItemById && getLostItemById(id));

      if (!currentItem) {
        setIsLoadingItem(true);
        try {
          const lostRes = await itemsApi.getLostById(id).catch(() => null);
          if (lostRes && lostRes.item) {
            currentItem = lostRes.item;
          } else {
            const foundRes = await itemsApi.getFoundById(id).catch(() => null);
            if (foundRes && foundRes.item) {
              currentItem = foundRes.item;
            }
          }
        } catch (err) {
          console.error('[ItemDetailPage] Error fetching item:', err);
        } finally {
          if (isMounted) setIsLoadingItem(false);
        }
      } else {
        setIsLoadingItem(false);
      }

      if (!isMounted || !currentItem) return;
      setItem(currentItem);

      // Determine if lost report
      const lostFlag = Boolean(
        currentItem.type === 'lost' ||
        (currentItem.id && String(currentItem.id).startsWith('lost-')) ||
        (currentItem.dateLost && !currentItem.custodyLocation)
      );

      // Fetch matches from real matching API
      setIsLoadingMatches(true);
      try {
        const itemId = currentItem._id || currentItem.id;
        let apiMatches = [];
        if (lostFlag) {
          const matchRes = await matchesApi.getForLost(itemId).catch(() => null);
          apiMatches = matchRes?.matches || [];
        } else {
          const matchRes = await matchesApi.getForFound(itemId).catch(() => null);
          apiMatches = matchRes?.matches || [];
        }

        if (isMounted) {
          setCandidateMatches(apiMatches);
        }
      } catch (err) {
        console.error('[ItemDetailPage] Error fetching matches:', err);
      } finally {
        if (isMounted) setIsLoadingMatches(false);
      }
    };

    loadItemAndMatches();

    return () => {
      isMounted = false;
    };
  }, [id, getItemById, getLostItemById]);

  // Loading state while fetching item from backend
  if (isLoadingItem) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-ldce-700 mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading item details...</p>
      </div>
    );
  }

  // If item does not exist, show "Item not found" and "Back to Feed"
  if (!item) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mx-auto">
          <PackageSearch className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Item not found
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
          The requested campus item with ID #{id} does not exist or may have been marked as resolved.
        </p>
        <div className="pt-2">
          <Link to="/feed">
            <Button variant="primary" size="md" iconLeft={ArrowLeft}>
              Back to Feed
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isLostReport = Boolean(
    item && (item.type === 'lost' || (item.id && String(item.id).startsWith('lost-')) || (item.dateLost && !item.custodyLocation))
  );

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!contactMessage.trim()) return;
    toast.success(`Message sent to ${item.postedBy}. You will be notified via campus portal.`, 'Message Dispatched');
    setContactMessage('');
    setShowContactModal(false);
  };

  const handleSendReport = (e) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    toast.info('Report submitted to LDCE Portal Administration for review.', 'Report Received');
    setReportReason('');
    setShowReportModal(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Top Breadcrumb Navigation & Share Button */}
      <div className="flex items-center justify-between">
        <Link to="/feed">
          <Button variant="ghost" size="sm" iconLeft={ArrowLeft} className="text-slate-600 hover:text-slate-900">
            Back to Feed
          </Button>
        </Link>

        <Button
          variant="secondary"
          size="sm"
          iconLeft={Share2}
          onClick={() => {
            navigator.clipboard?.writeText(window.location.href);
            toast.success('Item notice link copied to clipboard.');
          }}
        >
          Share Notice
        </Button>
      </div>

      {/* Main Side-by-Side (Desktop) / Stacked (Mobile) Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Item Image & Safe Custody (5 cols on desktop) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Image Display */}
          <div className="relative rounded-lg border border-slate-200 bg-white overflow-hidden shadow-card">
            <div className="h-72 sm:h-96 w-full bg-slate-100 overflow-hidden">
              {!imageError ? (
                <img
                  src={item.imageId ? `/api/images/${item.imageId}` : (item.image || 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=800&auto=format&fit=crop&q=80')}
                  alt={item.title}
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-50 p-6">
                  <PackageSearch className="w-12 h-12 mb-2 opacity-50" />
                  <span className="text-xs text-slate-500 font-medium">Image preview unavailable</span>
                </div>
              )}

              {/* Badges on Image */}
              <div className="absolute top-3 left-3">
                <CategoryBadge category={item.category} size="sm" />
              </div>
              <div className="absolute top-3 right-3">
                <span className={`text-[11px] font-semibold tracking-wide uppercase px-2.5 py-1 rounded-full text-white shadow-subtle backdrop-blur-sm ${isLostReport ? 'bg-amber-600/95' : 'bg-emerald-700/95'}`}>
                  {isLostReport ? 'Lost Item' : 'Found Item'}
                </span>
              </div>
            </div>
          </div>

          {/* Safe Custody Location Notice / Last Known Location */}
          <Card>
            <CardContent className="p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-slate-900">
                <Building2 className="w-4 h-4 text-ldce-700 shrink-0" />
                <span>{isLostReport ? 'Last Known Campus Location' : 'Current Safe Custody Location'}</span>
              </div>
              <p className="font-medium text-slate-800 bg-slate-50 p-2.5 rounded border border-slate-200">
                {isLostReport ? (item.lastKnownLocation || `${item.location} (${item.subLocation || 'Campus Area'})`) : (item.custodyLocation || 'Gate 1 Security Cabin')}
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {isLostReport 
                  ? 'If you have found or seen this item on campus, please submit a possible match or notify the owner.' 
                  : 'To claim this item, visit this location in person with your LDCE identity card and answer ownership verification questions.'}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Detailed Information & Actions (7 cols on desktop) */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-mono font-medium text-slate-400 uppercase">
                  Item Reference #{item.id}
                </span>
                <Badge variant={isLostReport ? 'lost' : 'found'} dot size="sm">
                  {isLostReport ? 'Lost Item Report' : 'Found Item Active'}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                {item.title}
              </h1>

              {/* Date & Location Summary */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 font-medium text-slate-700">
                  <MapPin className={`w-4 h-4 shrink-0 ${isLostReport ? 'text-rose-600' : 'text-ldce-700'}`} />
                  <span>
                    <strong>{isLostReport ? 'Last Known:' : 'Found Location:'}</strong> {item.location}
                  </span>
                  {item.subLocation && <span className="text-slate-400 font-normal">({item.subLocation})</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{isLostReport ? 'Reported Lost' : 'Found'} {item.dateLost || item.dateFound}</span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-2">
              {/* Key Item Specifics Grid: Brand, Model, Color, Condition */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Item Specifications
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">Brand</span>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5 truncate">{item.brand || 'Unbranded'}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">Model</span>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5 truncate">{item.model || 'Standard'}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">Color</span>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5 truncate">{item.color || 'Not specified'}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">Condition</span>
                    <p className="text-xs font-semibold text-slate-900 mt-0.5 truncate">{item.condition || 'Used'}</p>
                  </div>
                </div>
              </div>

              {/* Item Description */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Description & Context
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-slate-50/70 p-3.5 rounded-lg border border-slate-200">
                  {item.description}
                </p>
              </div>

              {/* Posted By (Campus Member Attribution - Protected from Private Info Leakage) */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Posted By Finder
                </h3>
                <div className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 bg-white">
                  <div className="flex items-center space-x-3 min-w-0">
                    <Avatar name={item.postedBy} size="md" />
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 truncate">
                        <span>{item.postedBy}</span>
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" title="Verified Campus Member" />
                      </h4>
                      <p className="text-xs text-slate-500 truncate">{item.userRole}</p>
                    </div>
                  </div>
                  <Badge variant="primary" size="sm">
                    Verified Finder
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Personal phone numbers and emails are kept confidential to prevent spam. Communication happens through the portal or safe custody desk.
                </p>
              </div>

              {/* Action Buttons: Primary (Contact Finder) & Secondary (Report Incorrect Information) */}
              {item.status === 'resolved' ? (
                <div className="pt-3 border-t border-slate-100">
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-3 text-xs text-emerald-800">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-bold block">Item Return Resolved</span>
                      <span className="text-[11px] text-emerald-700">This campus item has been successfully verified, returned to its owner, and marked as resolved.</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <Button
                    variant="primary"
                    size="md"
                    iconLeft={MessageSquare}
                    onClick={() => setShowContactModal(true)}
                    className="w-full sm:w-auto font-semibold px-6"
                  >
                    Contact Finder
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    iconLeft={AlertCircle}
                    onClick={() => setShowReportModal(true)}
                    className="text-xs text-slate-500 hover:text-red-700 hover:bg-red-50"
                  >
                    Report Incorrect Information
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Possible Match Section (Supported for both Lost Item Reports and Found Items) */}
      <div className="pt-4 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="space-y-0.5">
            <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Possible Match
            </h3>
            <p className="text-xs text-slate-500 italic">
              {isLostReport ? '"Someone might have found your item."' : '"Someone may have lost this item on campus."'}
            </p>
          </div>

          <Badge variant={candidateMatches.length > 0 ? "found" : "default"} size="sm">
            {candidateMatches.length} Candidate{candidateMatches.length === 1 ? '' : 's'} (≥ 70%)
          </Badge>
        </div>

        {candidateMatches.length > 0 ? (
          <div className="space-y-3">
            {candidateMatches.map((match, idx) => (
              <PossibleMatchCard
                key={match.foundItem?._id || match.foundItem?.id || match.lostItem?._id || match.lostItem?.id || match._id || idx}
                match={match}
                isLostMode={isLostReport}
              />
            ))}
          </div>
        ) : (
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-1.5">
            <p className="text-xs text-slate-600 font-medium">
              No possible matches found yet.
            </p>
            <p className="text-[11px] text-slate-400">
              No potential matches currently exceed the 70% confidence threshold. Our rule-based engine will keep checking whenever new items are posted across LDCE.
            </p>
          </div>
        )}
      </div>

      {/* Contact Finder Modal */}
      {showContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-lg border border-slate-200 shadow-modal max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-ldce-700" />
                <h3 className="text-sm font-bold text-slate-900">Message {item.postedBy}</h3>
              </div>
              <button
                onClick={() => setShowContactModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Describe your lost item or claim details to the finder. Your registered student email will be used for follow-up notifications.
            </p>

            <form onSubmit={handleSendMessage} className="space-y-3">
              <textarea
                rows={4}
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                placeholder="e.g. Hi, this calculator might be mine. I lost it during morning tutorial, and it has my initials on the back..."
                className="w-full text-xs p-3 rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-ldce-700 focus:border-ldce-700 text-slate-900"
                required
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button variant="secondary" size="sm" onClick={() => setShowContactModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" iconLeft={Send}>
                  Send Message
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Incorrect Information Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-lg border border-slate-200 shadow-modal max-w-md w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <h3 className="text-sm font-bold text-slate-900">Report Incorrect Information</h3>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Let the portal administrators know if this post contains misleading information, inaccurate location, or has already been resolved.
            </p>

            <form onSubmit={handleSendReport} className="space-y-3">
              <textarea
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Explain what information is inaccurate..."
                className="w-full text-xs p-3 rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-600 text-slate-900"
                required
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button variant="secondary" size="sm" onClick={() => setShowReportModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" size="sm">
                  Submit Report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ItemDetailPage;
