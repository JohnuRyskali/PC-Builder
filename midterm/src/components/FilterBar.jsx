const categories = ['All', 'CPU', 'Motherboard', 'Memory', 'Video Card'];

export const FilterBar = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedBrand = 'All',
  onBrandChange,
  selectedSocket = 'All',
  onSocketChange,
  selectedRamType = 'All',
  onRamTypeChange,
  maxPrice = '',
  onMaxPriceChange,
  pageSize = 12,
  onPageSizeChange,
  sortBy,
  onSortChange
}) => {
  return (
    <div className="filter-bar" style={styles.container}>
      <input
        type="text"
        placeholder="Search components..."
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        style={styles.searchInput}
      />

      <div style={styles.categoryGroup}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            style={{
              ...styles.categoryBtn,
              ...(selectedCategory === cat ? styles.activeCategoryBtn : {})
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <select value={selectedBrand} onChange={(event) => onBrandChange?.(event.target.value)} style={styles.sortSelect}>
        <option value="All">All Brands</option>
        <option value="AMD">AMD</option>
        <option value="Intel">Intel</option>
        <option value="ASUS">ASUS</option>
        <option value="Gigabyte">Gigabyte</option>
      </select>

      <select value={selectedSocket} onChange={(event) => onSocketChange?.(event.target.value)} style={styles.sortSelect}>
        <option value="All">All Sockets</option>
        <option value="AM4">AM4</option>
        <option value="AM5">AM5</option>
        <option value="LGA1700">LGA1700</option>
        <option value="LGA1200">LGA1200</option>
        <option value="LGA1851">LGA1851</option>
      </select>

      <select value={selectedRamType} onChange={(event) => onRamTypeChange?.(event.target.value)} style={styles.sortSelect}>
        <option value="All">All RAM Types</option>
        <option value="DDR4">DDR4</option>
        <option value="DDR5">DDR5</option>
      </select>

      <input
        type="number"
        min="1"
        value={maxPrice}
        onChange={(event) => onMaxPriceChange?.(event.target.value)}
        placeholder="Max price"
        style={styles.sortSelect}
        aria-label="Maximum price"
      />

      <select value={pageSize} onChange={(event) => onPageSizeChange?.(Number(event.target.value))} style={styles.sortSelect}>
        <option value="12">12 per page</option>
        <option value="24">24 per page</option>
        <option value="48">48 per page</option>
      </select>

      <select
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value)}
        style={styles.sortSelect}
      >
        <option value="name-asc">Name (A-Z)</option>
        <option value="name-desc">Name (Z-A)</option>
        <option value="price-asc">Price: Low to High</option>  {/* <--- Сортировка по цене */}
        <option value="price-desc">Price: High to Low</option> {/* <--- Сортировка по цене */}
        <option value="tdp-desc">Highest TDP</option>
        <option value="tdp-asc">Lowest TDP</option>
      </select>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '24px',
    padding: '16px',
    backgroundColor: '#1e1e24',
    borderRadius: '10px'
  },
  searchInput: {
    padding: '10px 14px',
    borderRadius: '6px',
    border: '1px solid #333',
    backgroundColor: '#121214',
    color: '#fff',
    fontSize: '14px',
    minWidth: '220px',
    flex: '1'
  },
  categoryGroup: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap'
  },
  categoryBtn: {
    padding: '8px 14px',
    borderRadius: '6px',
    borderStyle: 'solid',
    borderWidth: '1px',
    borderColor: '#333',
    backgroundColor: '#121214',
    color: '#aaa',
    cursor: 'pointer',
    fontSize: '13px',
    transition: 'all 0.2s'
  },
  activeCategoryBtn: {
    backgroundColor: '#2563eb',
    color: '#fff',
    borderColor: '#2563eb'
  },
  sortSelect: {
    padding: '10px 12px',
    borderRadius: '6px',
    border: '1px solid #333',
    backgroundColor: '#121214',
    color: '#fff',
    fontSize: '14px',
    cursor: 'pointer'
  }
};