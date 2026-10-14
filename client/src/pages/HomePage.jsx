import React from 'react';
import { Link } from 'react-router-dom';
import { 
  HelpCircle, 
  PlusCircle, 
  Search, 
  CheckCircle2, 
  ArrowRight, 
  Building2, 
  Compass
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';

export const HomePage = () => {
  const steps = [
    {
      step: '01',
      title: 'Report Lost',
      description: 'Submit an item report with details, category, approximate time, and the campus department or room where it was misplaced.',
      badgeVariant: 'lost',
      icon: HelpCircle,
    },
    {
      step: '02',
      title: 'Community Finds',
      description: 'Peers, lab attendants, or security staff spot unattended items across LDCE blocks and post details to the feed.',
      badgeVariant: 'found',
      icon: PlusCircle,
    },
    {
      step: '03',
      title: 'Possible Match',
      description: 'Check campus notices and compare descriptions, timestamps, and locations to connect missing items with finders.',
      badgeVariant: 'default',
      icon: Search,
    },
    {
      step: '04',
      title: 'Return the Item',
      description: 'Confirm ownership through unique identifying details and safely collect your item from the finder or custody desk.',
      badgeVariant: 'resolved',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-10 max-w-5xl mx-auto py-2">
      {/* Hero Section - Restrained, Real Academic Service */}
      <section className="bg-white rounded-lg border border-slate-200 p-6 sm:p-10 shadow-card relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="primary" dot size="sm">
                Official Campus Portal
              </Badge>
              <span className="text-xs text-slate-500 font-medium">
                L.D. College of Engineering, Ahmedabad
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
              Lost it? Found it? Let's reunite it.
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              An easy way for LDCE students and staff to report lost belongings, post found items, and help return them to their owners.
            </p>

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <Link to="/lost/new">
                <Button variant="primary" size="md" iconLeft={HelpCircle}>
                  Report Lost Item
                </Button>
              </Link>
              <Link to="/found/new">
                <Button variant="secondary" size="md" iconLeft={PlusCircle}>
                  I Found Something
                </Button>
              </Link>
              <Link to="/feed">
                <Button variant="ghost" size="md" iconLeft={Compass} className="text-slate-600">
                  Browse Campus Feed
                </Button>
              </Link>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-center justify-center p-6 bg-slate-50 rounded-xl border border-slate-200/80 shrink-0 text-center w-52">
            <img
              src="/ldce-logo.png"
              alt="L.D. College of Engineering Official Crest"
              className="w-24 h-24 object-contain rounded-full shadow-sm bg-white p-1 border border-slate-200 mb-3"
            />
            <span className="text-xs font-bold text-slate-800 tracking-tight">LDCE Ahmedabad</span>
            <span className="text-[11px] text-slate-500">Est. 1948</span>
          </div>
        </div>
      </section>

      {/* Simple Process Section (1. Report Lost, 2. Community Finds, 3. Possible Match, 4. Return the Item) */}
      <section className="space-y-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            How It Works
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-0.5">
            A simple return workflow for the campus
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((item) => {
            const IconComponent = item.icon;
            return (
              <Card key={item.step} className="flex flex-col justify-between">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-slate-400">
                      STEP {item.step}
                    </span>
                    <div className="w-8 h-8 rounded bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700">
                      <IconComponent className="w-4 h-4" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* LDCE Student and Staff Community Focus Section */}
      <section className="bg-slate-50 rounded-lg border border-slate-200 p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <img
              src="/ldce-logo.png"
              alt="LDCE Emblem"
              className="w-12 h-12 object-contain rounded-full shrink-0 border border-slate-200 bg-white p-1 shadow-xs hidden sm:block"
            />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-ldce-800" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                  Built specifically for the LDCE Community
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                LnF LDCE is an internal service for students, professors, and administrative staff across 
                all 14 engineering departments, labs, workshops, the central library, and canteen. 
                By reporting items promptly and depositing valuable belongings with designated department offices 
                or campus security cabins, we ensure belongings reach their rightful owners safely.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <Link to="/feed">
              <Button variant="secondary" size="sm" iconRight={ArrowRight} className="w-full sm:w-auto">
                Explore Feed
              </Button>
            </Link>
            <Link to="/lost/new">
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                File a Notice
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
