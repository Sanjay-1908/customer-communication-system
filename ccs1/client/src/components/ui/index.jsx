import React from 'react';
import { createPortal } from 'react-dom';
import { InformationCircleIcon, CheckCircleIcon, XCircleIcon, ExclamationTriangleIcon, XMarkIcon } from '@heroicons/react/24/outline';

const cx = (...classes) => classes.filter(Boolean).join(' ');

export const Avatar = ({ name = '?', src, size = 'md', className = '' }) => {
  const safeName = name || '?';
  const initials = safeName.split(' ').map(n => n[0] || '').join('').substring(0, 2).toUpperCase();
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-20 h-20 text-xl'
  };
  
  if (src) {
    return (
      <img src={src} alt={safeName} className={cx("rounded-full object-cover flex-shrink-0 shadow-sm border border-border/50", sizes[size], className)} />
    );
  }

  return (
    <div className={cx("rounded-full flex items-center justify-center font-bold text-white bg-gradient-to-br from-indigo-500 to-purple-600 flex-shrink-0 shadow-glow relative border border-white/10", sizes[size], className)}>
      {initials}
    </div>
  );
};

export const Badge = ({ children, color = 'gray', className = '' }) => {
  const colors = {
    gray: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
    indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    green: 'bg-green-500/10 text-green-400 border-green-500/20',
    red: 'bg-red-500/10 text-red-400 border-red-500/20',
    yellow: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  };
  return (
    <span className={cx("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border", colors[color], className)}>
      {children}
    </span>
  );
};

export const Button = React.forwardRef(({ variant = 'primary', size = 'md', className = '', loading, disabled, children, ...props }, ref) => {
  const baseStyle = "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus-ring disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 whitespace-nowrap";
  const variants = {
    primary: "bg-gradient-to-r from-accent to-accent-hover text-white shadow-glow hover:shadow-lg hover:shadow-accent/40 border border-white/10",
    secondary: "bg-elevated text-primary border border-border hover:bg-hover hover:border-white/20",
    danger: "bg-danger text-white border border-danger/50 hover:bg-red-600",
    ghost: "bg-transparent text-secondary hover:text-primary hover:bg-hover",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2.5 text-sm gap-2",
    lg: "px-6 py-3 text-base gap-3",
  };
  return (
    <button ref={ref} disabled={disabled || loading} className={cx(baseStyle, variants[variant], sizes[size], className)} {...props}>
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
});

export const Card = ({ children, className = '', ...props }) => {
  return (
    <div className={cx("bg-surface border border-border rounded-xl shadow-lg relative overflow-hidden", className)} {...props}>
      {children}
    </div>
  );
};

export const Drawer = ({ open, onClose, title, children, footer }) => {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="fixed inset-0 bg-base/80 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div className="relative w-full max-w-[480px] h-full bg-surface border-l border-border shadow-2xl flex flex-col transform transition-transform duration-300 animate-slide-left">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-primary">{title}</h2>
          <button onClick={onClose} className="p-2 text-secondary hover:text-primary hover:bg-hover rounded-lg transition-colors">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && <div className="p-6 border-t border-border bg-base/50 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center p-12 text-center animate-fade-in w-full">
    <div className="w-16 h-16 rounded-2xl bg-hover border border-border flex items-center justify-center text-secondary mb-6 shadow-inner">
      {typeof Icon === 'string' ? <span className="text-3xl">{Icon}</span> : <Icon className="w-8 h-8" />}
    </div>
    <h3 className="text-lg font-semibold text-primary mb-2">{title}</h3>
    <p className="text-sm text-secondary max-w-sm mb-6 leading-relaxed">{description}</p>
    {action}
  </div>
);

export const Input = React.forwardRef(({ label, icon: Icon, className = '', error, ...props }, ref) => {
  return (
    <div className={cx("space-y-1.5 w-full", className)}>
      {label && <label className="block text-sm font-medium text-secondary">{label}</label>}
      <div className="relative">
        {Icon && <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary"><Icon className="w-5 h-5" /></div>}
        <input 
          ref={ref}
          className={cx("w-full bg-base border border-border rounded-lg text-primary text-sm focus-ring placeholder-muted transition-colors px-4 py-2.5", Icon && "pl-10", error && "border-danger focus-visible:ring-danger")} 
          {...props} 
        />
      </div>
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  );
});

export const Select = React.forwardRef(({ label, icon: Icon, className = '', error, children, ...props }, ref) => {
  return (
    <div className={cx("space-y-1.5 w-full", className)}>
      {label && <label className="block text-sm font-medium text-secondary">{label}</label>}
      <div className="relative">
        {Icon && <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary"><Icon className="w-5 h-5" /></div>}
        <select 
          ref={ref}
          className={cx("w-full bg-base border border-border rounded-lg text-primary text-sm focus-ring transition-colors px-4 py-2.5 appearance-none", Icon && "pl-10", error && "border-danger")} 
          {...props} 
        >
          {children}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-secondary">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
        </div>
      </div>
      {error && <p className="text-xs text-danger mt-1">{error}</p>}
    </div>
  );
});

export const Modal = ({ open, onClose, title, children, footer, maxWidth = 'max-w-md' }) => {
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-base/80 backdrop-blur-sm transition-opacity" onClick={onClose} />
      <div className={cx("relative w-full bg-surface border border-border rounded-2xl shadow-2xl flex flex-col transform transition-all duration-200 scale-100 max-h-[90vh]", maxWidth)}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <h2 className="text-lg font-semibold text-primary">{title}</h2>
          <button onClick={onClose} className="p-1.5 text-secondary hover:text-primary hover:bg-hover rounded-lg transition-colors">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
        {footer && <div className="p-6 border-t border-border bg-base/50 flex justify-end gap-3 rounded-b-2xl flex-shrink-0">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};

export const PageHeader = ({ title, subtitle, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
    <div>
      <h1 className="text-2xl font-bold text-primary tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-secondary mt-1">{subtitle}</p>}
    </div>
    {action && <div>{action}</div>}
  </div>
);

export const Skeleton = ({ variant = 'text', className = '' }) => {
  const variants = {
    text: "h-4 rounded bg-elevated w-full",
    card: "h-32 rounded-xl bg-elevated w-full",
    avatar: "h-10 w-10 rounded-full bg-elevated",
  };
  return <div className={cx("animate-pulse", variants[variant], className)} />;
};

export const Spinner = ({ size = 'md', className = '' }) => {
  const sizes = { sm: 'w-4 h-4 border-2', md: 'w-6 h-6 border-2', lg: 'w-8 h-8 border-3', xl: 'w-12 h-12 border-4' };
  return (
    <div className={cx("rounded-full border-border border-t-accent animate-spin", sizes[size], className)} />
  );
};

export const StatCard = ({ label, value, trend, icon: Icon, color = 'indigo' }) => {
  const colors = {
    indigo: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    green: 'text-green-400 bg-green-500/10 border-green-500/20',
    yellow: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20',
    red: 'text-red-400 bg-red-500/10 border-red-500/20',
  };
  return (
    <Card className="p-5 flex flex-col group hover:border-border-active transition-colors">
      <div className="flex justify-between items-start mb-4">
        <div className={cx("w-10 h-10 rounded-xl flex items-center justify-center border", colors[color])}>
          <Icon className="w-5 h-5 text-current" />
        </div>
        {trend && (
          <span className={cx("text-xs font-medium px-2 py-1 rounded-full", trend > 0 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400')}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div>
        <h4 className="text-3xl font-bold text-primary mb-1 tracking-tight">{value}</h4>
        <p className="text-sm text-secondary font-medium">{label}</p>
      </div>
      <div className="mt-4 flex h-1.5 w-full gap-1">
        {[...Array(5)].map((_, i) => (
          <div key={i} className={cx("h-full flex-1 rounded-full", i < 3 ? (colors[color] || colors.indigo).split(' ')[1] : 'bg-elevated')} />
        ))}
      </div>
    </Card>
  );
};

export const StatusBadge = ({ status }) => {
  const config = {
    open: { label: 'Open', color: 'bg-info/10 text-info border-l-info' },
    in_progress: { label: 'In Progress', color: 'bg-warning/10 text-warning border-l-warning' },
    waiting: { label: 'Waiting', color: 'bg-gray-500/10 text-secondary border-l-gray-500' },
    resolved: { label: 'Resolved', color: 'bg-success/10 text-success border-l-success' },
    closed: { label: 'Closed', color: 'bg-base text-muted border-l-muted' },
  }[status?.toLowerCase()] || { label: status, color: 'bg-elevated text-secondary border-l-border' };

  return (
    <span className={cx("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border border-transparent border-l-2", config.color)}>
      {config.label}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const config = {
    low: { label: 'Low', dot: 'bg-gray-400' },
    medium: { label: 'Medium', dot: 'bg-info' },
    high: { label: 'High', dot: 'bg-warning' },
    urgent: { label: 'Urgent', dot: 'bg-danger animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]' },
  }[priority?.toLowerCase()] || { label: priority, dot: 'bg-gray-500' };

  return (
    <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <div className={cx("w-2 h-2 rounded-full", config.dot)} />
      <span className="text-xs font-medium text-secondary hover:text-primary transition-colors">{config.label}</span>
    </div>
  );
};
