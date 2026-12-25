const EmptyState = ({ hasFilters, onResetFilters, onAddClick }) => {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <polyline points="9 12 11 14 15 10" />
        </svg>
      </div>
      <h3>{hasFilters ? 'No matching subscriptions' : 'No subscriptions tracked yet'}</h3>
      <p>
        {hasFilters
          ? 'No services match your current status tab, friction filter, or search query.'
          : 'Add your first subscription or free trial to calculate its real UTC lock-in deadline.'}
      </p>
      {hasFilters ? (
        <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
          Reset Filters
        </button>
      ) : (
        <button type="button" className="btn btn-primary" onClick={onAddClick}>
          + Add Subscription
        </button>
      )}
    </div>
  );
};

export default EmptyState;
