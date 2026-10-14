import React from 'react';
import Avatar from '../ui/Avatar';

export const UserAvatar = ({ name, role, size = 'sm', showRole = false, className = '' }) => {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <Avatar name={name} size={size} />
      {showRole && (
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-900 truncate leading-tight">{name}</p>
          {role && <p className="text-[10px] text-slate-500 truncate leading-tight">{role}</p>}
        </div>
      )}
    </div>
  );
};

export default UserAvatar;
