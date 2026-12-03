import { memo } from 'react';
import { Link } from 'react-router-dom';

// Category Color
const getBadgeColor = (category) => {
  switch (category) {
    case 'CPU':
      return '#ef4444';
    case 'Motherboard':
      return '#10b981';
    case 'Memory':
      return '#f59e0b';
    case 'Video Card':
      return '#8b5cf6';
    default:
      return '#6b7280';
  }
};

export const HardwareCard = memo(function HardwareCard({ item, onAddToBuild, disabled = false }) {
  const badgeColor = getBadgeColor(item.category);
  const searchQuery = encodeURIComponent(item.name);
  const usedListingUrl = `https://www.olx.kz/list/?q=${searchQuery}`;
  const newProductUrl = `https://www.dns-shop.ru/search/?q=${searchQuery}`;

  return (
    <div className="hardware-card" style={styles.card}>
      <div style={styles.header}>
        <span style={{ ...styles.badge, backgroundColor: badgeColor }}>
          {item.category}
        </span>
        {/* Отображение цены в правом верхнем углу карточки */}
        <span style={styles.price}>
          {item.price ? `$${item.price}` : 'N/A'}
        </span>
      </div>

      <h3 style={styles.title}>{item.name}</h3>

      <div style={styles.specs}>
        {item.socket && <div>🔌 Socket: <b>{item.socket}</b></div>}
        {item.ram_type && <div>🧠 Memory Type: <b>{item.ram_type}</b></div>}
        {item.tdp && <div>⚡ TDP: <b>{item.tdp} W</b></div>}
        {item.vram && <div>🎮 VRAM: <b>{item.vram} GB</b></div>}
      </div>

      <div className="hardware-card-actions" style={styles.actions}>
        <Link
          to={`/items/${encodeURIComponent(String(item.id))}`}
          style={{ ...styles.detailsBtn, textDecoration: 'none', textAlign: 'center' }}
        >
          Details
        </Link>
        <button 
          type="button"
          disabled={disabled}
          style={{
            ...styles.addBtn,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.6 : 1,
          }}
          onClick={(e) => {
            e.stopPropagation();
            onAddToBuild(item);
          }}
        >
          + Add to Build
        </button>
      </div>

      <details className="hardware-buy-options">
        <summary>Where to buy</summary>
        <div className="hardware-buy-options-menu">
          <a
            href={usedListingUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Search OLX.kz for used ${item.name}`}
          >
            Used · OLX.kz
          </a>
          <a
            href={newProductUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Search DNS for new ${item.name}`}
          >
            New · DNS
          </a>
        </div>
      </details>
    </div>
  );
});

const styles = {
  card: {
    backgroundColor: '#1e1e24',
    borderRadius: '8px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    borderStyle: 'solid',
    borderWidth: '1px',
    borderColor: '#2d2d35'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px'
  },
  badge: {
    color: '#fff',
    fontSize: '10px',
    fontWeight: 'bold',
    padding: '3px 8px',
    borderRadius: '4px',
    textTransform: 'uppercase',
    display: 'inline-block'
  },
  price: {
    color: '#34d399',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  title: {
    fontSize: '15px',
    margin: '0 0 12px 0',
    color: '#fff',
    minHeight: '40px'
  },
  specs: {
    fontSize: '13px',
    color: '#aaa',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    marginBottom: '16px'
  },
  actions: {
    display: 'flex',
    gap: '8px'
  },
  detailsBtn: {
    flex: 1,
    padding: '8px',
    borderRadius: '6px',
    borderStyle: 'solid',
    borderWidth: '1px',
    borderColor: '#444',
    backgroundColor: '#2a2a32',
    color: '#fff',
    cursor: 'pointer'
  },
  addBtn: {
    flex: 1.5,
    padding: '8px',
    borderRadius: '6px',
    borderStyle: 'none',
    backgroundColor: '#2563eb',
    color: '#fff',
    fontWeight: 'bold',
    cursor: 'pointer'
  }
};