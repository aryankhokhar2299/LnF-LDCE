import React from 'react';
import { Link } from 'react-router-dom';
import { Check, MapPin, Calendar, ExternalLink } from 'lucide-react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

export const PossibleMatchCard = ({ match, isLostMode = true, className = '' }) => {
  if (!match) return null;

  const { percentage, matchedFields = [], foundItem, lostItem } = match;
  // If viewing a lost post, target item to show is the found item; if viewing found, target is lost
  const targetItem = isLostMode ? (foundItem || lostItem) : (lostItem || foundItem);

  if (!targetItem) return null;

  const targetId = targetItem._id || targetItem.id;
  const targetImage = targetItem.imageId ? `/api/images/${targetItem.imageId}` : (targetItem.image || null);

  // Visual accent styling based on score level
  const isHighMatch = percentage >= 80;
  const isModerateMatch = percentage >= 70 && percentage < 80;

  return (
    <div
      className={`bg-white rounded-xl border p-4 sm:p-5 shadow-subtle space-y-4 transition-all hover:border-slate-300 ${
        isHighMatch
          ? 'border-emerald-200 ring-1 ring-emerald-500/20'
          : isModerateMatch
          ? 'border-blue-200'
          : 'border-slate-200'
      } ${className}`}
    >
      {/* Header: Score and Uncertain phrasing */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="font-bold text-base text-slate-900 tracking-tight">
              Possible Match — {percentage}% Match
            </span>
            <Badge
              variant={isHighMatch ? 'found' : 'info'}
              size="sm"
              dot
            >
              {isHighMatch ? 'Strong Probability' : 'Moderate Match'}
            </Badge>
          </div>
          <p className="text-xs text-slate-600 font-medium italic">
            {isLostMode ? '"Someone might have found your item."' : '"A student may be looking for this item."'}
          </p>
        </div>

        <div className="text-[11px] text-slate-400 font-mono">
          Ref #{targetId}
        </div>
      </div>

      {/* Item Quick Overview */}
      <div className="flex items-start gap-3 sm:gap-4">
        {targetImage && (
          <img
            src={targetImage}
            alt={targetItem.title}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
          />
        )}
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="text-[11px] uppercase font-bold text-slate-400">
            {isLostMode ? 'Found Item:' : 'Lost Item:'}
          </div>
          <h4 className="font-semibold text-sm text-slate-900 line-clamp-1">
            {targetItem.title}
          </h4>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {targetItem.description}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-ldce-700 shrink-0" />
              <span>{targetItem.location} ({targetItem.subLocation || 'Campus'})</span>
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{targetItem.dateFound || targetItem.dateLost || 'Recent'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Matching Characteristics Checklist */}
      <div className="bg-slate-50/80 rounded-lg p-3 border border-slate-100 space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 block">
          Matching characteristics:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {matchedFields.map((field) => {
            const formattedField = field ? field.charAt(0).toUpperCase() + field.slice(1) : '';
            return (
              <div
                key={field}
                className="flex items-center gap-1.5 text-slate-800 font-medium"
              >
                <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
                <span className="text-[11px] truncate">{formattedField}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-[11px] text-slate-500 leading-tight">
          Inspect photo and verify distinctive marks before making a formal claim.
        </p>
        <Link to={`/item/${targetId}`} className="shrink-0">
          <Button
            variant="primary"
            size="sm"
            iconRight={ExternalLink}
            className="w-full sm:w-auto font-medium"
          >
            {isLostMode ? 'View Found Item' : 'View Lost Item'}
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default PossibleMatchCard;
