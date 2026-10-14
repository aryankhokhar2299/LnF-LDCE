import React from 'react';
import { ShieldCheck, Award, HeartHandshake, PackageCheck, SearchCheck, Info } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Badge from '../ui/Badge';

export const PointsCard = ({
  yourPoints = 0,
  itemsFound = 0,
  itemsReturned = 0,
  peopleHelped = 0,
  reputation = 'Community Member',
  rank = '-',
  userName = 'You',
  className = ''
}) => {
  const stats = [
    {
      label: 'Your Points',
      value: yourPoints,
      unit: 'pts',
      icon: Award,
      accent: 'text-ldce-900',
      bgAccent: 'bg-ldce-50 border-ldce-100'
    },
    {
      label: 'Items Found',
      value: itemsFound,
      unit: 'posted',
      icon: SearchCheck,
      accent: 'text-slate-800',
      bgAccent: 'bg-slate-50 border-slate-200'
    },
    {
      label: 'Items Returned',
      value: itemsReturned,
      unit: 'verified',
      icon: PackageCheck,
      accent: 'text-emerald-700',
      bgAccent: 'bg-emerald-50 border-emerald-100'
    },
    {
      label: 'People Helped',
      value: peopleHelped,
      unit: 'peers',
      icon: HeartHandshake,
      accent: 'text-sky-700',
      bgAccent: 'bg-sky-50 border-sky-100'
    },
    {
      label: 'Reputation',
      value: reputation,
      isTier: true,
      icon: ShieldCheck,
      accent: 'text-slate-900',
      bgAccent: 'bg-slate-100 border-slate-200'
    }
  ];

  return (
    <Card className={`border border-slate-200 shadow-card overflow-hidden ${className}`}>
      {/* Top Header of Points Card */}
      <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-white/10 flex items-center justify-center text-white shrink-0">
            <Award className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
              Community Service Portfolio
              <span className="text-[11px] font-normal text-slate-300">
                • {userName}
              </span>
            </h3>
            <p className="text-[11px] text-slate-300">
              Campus Rank: <strong className="text-white">#{rank}</strong> of all active LDCE contributors
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-center">
          <Badge variant="primary" size="sm" className="bg-white/15 text-white border-white/20">
            Confirmed Return Workflow
          </Badge>
        </div>
      </div>

      {/* Main 5-Column Stats Grid */}
      <CardContent className="p-4 sm:p-5 bg-white">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                id={`points-card-stat-${idx}`}
                className={`p-3.5 rounded-lg border flex flex-col justify-between transition-colors ${stat.bgAccent}`}
              >
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
                    {stat.label}
                  </span>
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${stat.accent}`} />
                </div>

                <div className="mt-1">
                  {stat.isTier ? (
                    <div className="space-y-0.5">
                      <span className="text-sm sm:text-base font-bold text-slate-900 block truncate leading-tight">
                        {stat.value}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium block">
                        Institutional Tier
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                        {stat.value}
                      </span>
                      {stat.unit && (
                        <span className="text-[10px] text-slate-500 font-medium lowercase">
                          {stat.unit}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Informational verification notice */}
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Points are awarded strictly through <strong>confirmed return workflows</strong> after the rightful owner verifies receipt. Submitting mock reports or unverified inquiries does not yield community points.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default PointsCard;
