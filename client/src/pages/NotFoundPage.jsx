import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import Button from '../components/ui/Button';

export const NotFoundPage = () => {
  return (
    <div className="max-w-md mx-auto py-16 text-center space-y-4">
      <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-bold text-lg">
        404
      </div>
      <h2 className="text-xl font-bold text-slate-900 tracking-tight">
        Page Not Found
      </h2>
      <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
        The requested campus notice or page does not exist or has been archived.
      </p>
      <div className="pt-2 flex justify-center gap-3">
        <Link to="/feed">
          <Button variant="primary" size="sm" iconLeft={Compass}>
            Return to Feed
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
