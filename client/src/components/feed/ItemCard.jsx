import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Calendar, ExternalLink } from 'lucide-react';
import { Card } from '../ui/Card';
import CategoryBadge from './CategoryBadge';
import UserAvatar from './UserAvatar';
import Button from '../ui/Button';

const CATEGORY_FALLBACK_IMAGES = {
  'Electronics': 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&auto=format&fit=crop&q=80',
  'Books': 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
  'Books & Stationery': 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80',
  'Stationery': 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&auto=format&fit=crop&q=80',
  'ID Cards & Documents': 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80',
  'ID Card': 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80',
  'Keys': 'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=800&auto=format&fit=crop&q=80',
  'Bags & Bottles': 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800&auto=format&fit=crop&q=80',
  'Wallet': 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&auto=format&fit=crop&q=80',
  'Laptop': 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=800&auto=format&fit=crop&q=80',
  'Mobile': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800&auto=format&fit=crop&q=80',
  'Accessories': 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&auto=format&fit=crop&q=80',
};

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=800&auto=format&fit=crop&q=80';

export const ItemCard = ({ item }) => {
  const [imageError, setImageError] = useState(false);

  const fallbackImage = CATEGORY_FALLBACK_IMAGES[item.category] || DEFAULT_IMAGE;
  const gridFsUrl = item.imageId ? `/api/images/${item.imageId}` : null;
  const imageSrc = !imageError && (gridFsUrl || item.image) ? (gridFsUrl || item.image) : fallbackImage;

  const formattedDate = React.useMemo(() => {
    const raw = item.dateFound || item.dateLost || item.createdAt;
    if (!raw) return 'Recent';
    if (typeof raw === 'string' && (raw.includes('Today') || raw.includes('Yesterday') || raw.includes('ago'))) {
      return raw;
    }
    try {
      const d = new Date(raw);
      if (isNaN(d.getTime())) return String(raw);
      const isToday = new Date().toDateString() === d.toDateString();
      if (isToday) return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return String(raw);
    }
  }, [item.dateFound, item.dateLost, item.createdAt]);

  const posterName = item.postedBy || item.foundBy?.name || item.reportedBy?.name || 'Campus Member';
  const posterRole = item.userRole || (item.foundBy?.role === 'staff' || item.reportedBy?.role === 'staff' ? 'Staff' : 'Student (LDCE Member)');
  const itemType = item.type || (item.custodyLocation ? 'found' : 'lost');

  return (
    <Card hoverable className="overflow-hidden flex flex-col justify-between transition-all duration-200 h-full">
      <div>
        {/* Item Image with Fallback & Clickable Link */}
        <Link to={`/item/${item.id || item._id}`} className="block relative h-48 sm:h-52 w-full bg-slate-100 border-b border-slate-100 overflow-hidden group">
          <img
            src={imageSrc}
            alt={item.title}
            onError={() => {
              if (!imageError) setImageError(true);
            }}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />

          {/* Category Chip floating on top-left of image */}
          <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
            <CategoryBadge category={item.category} size="xs" />
          </div>

          {/* Campus Status Badge floating on top-right */}
          <div className="absolute top-2.5 right-2.5 z-10 pointer-events-none">
            <span className={`text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-full backdrop-blur-sm shadow-subtle text-white ${
              itemType === 'lost' ? 'bg-amber-600/90' : 'bg-emerald-700/90'
            }`}>
              {itemType === 'lost' ? 'Lost Item' : 'Found Item'}
            </span>
          </div>
        </Link>

        {/* Card Body */}
        <div className="p-4 space-y-3">
          <div>
            <Link to={`/item/${item.id || item._id}`} className="group">
              <h3 className="text-base font-semibold text-slate-900 group-hover:text-ldce-800 transition-colors line-clamp-1 leading-snug">
                {item.title}
              </h3>
            </Link>
            <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          </div>

          {/* Location & Date Details */}
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 text-ldce-700 shrink-0" />
              <span className="truncate font-medium text-slate-700">{item.location}</span>
              {item.subLocation && (
                <span className="text-[11px] text-slate-400 truncate">({item.subLocation})</span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{formattedDate}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer: Poster Attribution & Full-Width View Details Button */}
      <div className="p-3.5 bg-slate-50/80 border-t border-slate-100 space-y-2.5 mt-auto">
        <UserAvatar name={posterName} role={posterRole} showRole size="sm" />

        <Link to={`/item/${item.id || item._id}`} className="block w-full">
          <Button
            variant="secondary"
            size="sm"
            iconRight={ExternalLink}
            className="w-full justify-center text-xs font-semibold h-8 bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-subtle"
          >
            View Details
          </Button>
        </Link>
      </div>
    </Card>
  );
};

export default ItemCard;
