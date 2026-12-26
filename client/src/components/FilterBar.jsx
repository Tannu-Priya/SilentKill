const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'urgent', label: 'Urgent' },
  { key: 'active', label: 'Active' },
  { key: 'killed', label: 'Killed' },
];

const FilterBar = ({
  status,
  onStatusChange,
  friction,
  onFrictionChange,
  search,
  onSearchChange,
  sort,
  onSortChange,
  summary,
}) => {
  const getCount = (tabKey) => {
    if (!summary) return null;
    switch (tabKey) {
      case 'all':
        return summary.totalCount;
      case 'urgent':
        return summary.urgentCount;
      case 'active':
        return summary.activeCount;
      case 'killed':
        return summary.killedCount;
      default:
        return null;
    }
  };

  return (
    <section className="filter-bar" aria-label="Filters and sorting">
      <div className="status-tabs" role="tablist" aria-label="Filter by status">
        {STATUS_TABS.map((tab) => {
          const count = getCount(tab.key);
          const isActive = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab ${tab.key === 'urgent' ? 'urgent-tab' : ''} ${
                isActive ? 'active' : ''
              }`}
              onClick={() => onStatusChange(tab.key)}
            >
              {tab.key === 'urgent' && count > 0 && (
                <span className="pulse-dot pulse-dot-sm" aria-hidden="true" />
              )}
              {tab.label}
              {count !== null && <span className="tab-count tabular">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="filter-controls">
        <div className="search-box">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="search-icon"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            className="search-input"
            placeholder="Search service..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search subscriptions"
          />
        </div>

        <select
          className="control-select"
          value={friction}
          onChange={(e) => onFrictionChange(e.target.value)}
          aria-label="Filter by cancellation friction"
        >
          <option value="all">All Friction</option>
          <option value="easy">Easy Cancel</option>
          <option value="medium">Medium Friction</option>
          <option value="hard">Hard Cancel</option>
        </select>

        <select
          className="control-select"
          value={sort}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label="Sort subscriptions"
        >
          <option value="lockIn">Soonest Lock-In</option>
          <option value="cost">Highest Burn</option>
          <option value="newest">Newest</option>
        </select>
      </div>
    </section>
  );
};

export default FilterBar;
