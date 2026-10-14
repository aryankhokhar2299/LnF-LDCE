import React from 'react';
import { Sparkles, HelpCircle } from 'lucide-react';
import PossibleMatchCard from './PossibleMatchCard';
import Badge from '../ui/Badge';

export const PossibleMatchList = ({
  matches = [],
  title = 'Possible Matches',
  subtitle = 'Someone might have found your item.',
  showThresholdBadge = true,
  threshold = 70,
  emptyMessage = 'No potential matches identified above 70% confidence threshold.'
}) => {
  if (!matches || matches.length === 0) {
    return (
      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center space-y-2">
        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
          <HelpCircle className="w-5 h-5" />
        </div>
        <p className="text-xs text-slate-600 font-medium">{emptyMessage}</p>
        <p className="text-[11px] text-slate-400">
          Our rule-based engine will keep checking whenever new found items are posted across LDCE.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900 tracking-tight flex items-center gap-2">
              {title}
              <span className="text-xs font-normal text-slate-500">
                ({matches.length})
              </span>
            </h3>
            <p className="text-xs text-slate-500 italic">"{subtitle}"</p>
          </div>
        </div>

        {showThresholdBadge && (
          <Badge variant="default" size="sm">
            ≥ {threshold}% Confidence
          </Badge>
        )}
      </div>

      <div className="space-y-3">
        {matches.map((match) => (
          <PossibleMatchCard
            key={`${match.lostItemId || 'lost'}-${match.foundItemId || 'found'}`}
            match={match}
          />
        ))}
      </div>
    </div>
  );
};

export default PossibleMatchList;
