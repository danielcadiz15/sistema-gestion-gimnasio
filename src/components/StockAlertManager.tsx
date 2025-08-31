import React, { useState, useEffect } from 'react';
import { Product, StockAlert } from '../types';
import firebaseService from '../services/firebase.service';

interface StockAlertManagerProps {
  products: Product[];
  gymId: string;
}

const StockAlertManager: React.FC<StockAlertManagerProps> = ({ products, gymId }) => {
  const [stockAlerts, setStockAlerts] = useState<StockAlert[]>([]);
  const [showAlerts, setShowAlerts] = useState(false);

  useEffect(() => {
    checkLowStock();
    loadStockAlerts();
  }, [products]);

  const checkLowStock = async () => {
    try {
      for (const product of products) {
        if (product.stock <= product.minStock) {
          // Verificar si ya existe una alerta para este producto
          const existingAlert = stockAlerts.find(alert => alert.productId === product.id);
          
          if (!existingAlert) {
            await firebaseService.createStockAlert({
              id: `stock_${product.id}_${Date.now()}`,
              productId: product.id,
              productName: product.name,
              currentStock: product.stock,
              minStock: product.minStock,
              alertType: product.stock === 0 ? 'out_of_stock' : 'low_stock',
              message: `${product.name} tiene stock bajo (${product.stock} unidades)`,
              timestamp: new Date().toISOString(),
              acknowledged: false,
              gymId: gymId
            });
          }
        }
      }
    } catch (error) {
      console.error('Error verificando stock bajo:', error);
    }
  };

  const loadStockAlerts = async () => {
    try {
      const alerts = await firebaseService.getStockAlerts();
      setStockAlerts(alerts);
    } catch (error) {
      console.error('Error cargando alertas de stock:', error);
    }
  };

  const acknowledgeAlert = async (alertId: string) => {
    try {
      // Actualizar alerta como reconocida
      await firebaseService.updateStockAlert(alertId, {
        acknowledged: true,
        acknowledgedAt: new Date().toISOString()
      });
      
      // Recargar alertas
      await loadStockAlerts();
    } catch (error) {
      console.error('Error reconociendo alerta:', error);
    }
  };

  const getLowStockProducts = () => {
    return products.filter(product => product.stock <= product.minStock);
  };

  const getOutOfStockProducts = () => {
    return products.filter(product => product.stock === 0);
  };

  const lowStockCount = getLowStockProducts().length;
  const outOfStockCount = getOutOfStockProducts().length;

  if (lowStockCount === 0 && outOfStockCount === 0) {
    return null;
  }

  return (
    <>
      {/* Botón de alertas */}
      <div className="stock-alert-button" onClick={() => setShowAlerts(true)}>
        <div className="alert-icon">
          {outOfStockCount > 0 ? '🚨' : '⚠️'}
        </div>
        <div className="alert-text">
          <span className="alert-count">
            {outOfStockCount > 0 ? outOfStockCount : lowStockCount}
          </span>
          <span className="alert-label">
            {outOfStockCount > 0 ? 'Sin stock' : 'Stock bajo'}
          </span>
        </div>
      </div>

      {/* Modal de alertas */}
      {showAlerts && (
        <div className="stock-alerts-modal">
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h3>📦 Alertas de Stock</h3>
                <p>Productos con stock bajo o agotado</p>
              </div>

              <div className="modal-body">
                {outOfStockCount > 0 && (
                  <div className="alert-section">
                    <h4 className="alert-title out-of-stock">
                      🚨 Sin Stock ({outOfStockCount})
                    </h4>
                    <div className="products-list">
                      {getOutOfStockProducts().map(product => (
                        <div key={product.id} className="product-item out-of-stock">
                          <div className="product-info">
                            <h5>{product.name}</h5>
                            <p>Stock: 0 unidades</p>
                            <p>Stock mínimo: {product.minStock} unidades</p>
                          </div>
                          <div className="product-actions">
                            <button 
                              onClick={() => acknowledgeAlert(product.id)}
                              className="btn btn-warning"
                            >
                              Reconocer
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {lowStockCount > 0 && (
                  <div className="alert-section">
                    <h4 className="alert-title low-stock">
                      ⚠️ Stock Bajo ({lowStockCount})
                    </h4>
                    <div className="products-list">
                      {getLowStockProducts()
                        .filter(product => product.stock > 0)
                        .map(product => (
                        <div key={product.id} className="product-item low-stock">
                          <div className="product-info">
                            <h5>{product.name}</h5>
                            <p>Stock: {product.stock} unidades</p>
                            <p>Stock mínimo: {product.minStock} unidades</p>
                          </div>
                          <div className="product-actions">
                            <button 
                              onClick={() => acknowledgeAlert(product.id)}
                              className="btn btn-warning"
                            >
                              Reconocer
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="alert-summary">
                  <div className="summary-item">
                    <span className="summary-label">Total sin stock:</span>
                    <span className="summary-value out-of-stock">{outOfStockCount}</span>
                  </div>
                  <div className="summary-item">
                    <span className="summary-label">Total stock bajo:</span>
                    <span className="summary-value low-stock">{lowStockCount}</span>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button 
                  onClick={() => setShowAlerts(false)}
                  className="btn btn-primary"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .stock-alert-button {
          position: fixed;
          bottom: 20px;
          right: 20px;
          background: ${outOfStockCount > 0 ? '#dc2626' : '#f59e0b'};
          color: white;
          padding: 15px 20px;
          border-radius: 50px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 10px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          transition: all 0.3s;
          z-index: 1000;
        }

        .stock-alert-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
        }

        .alert-icon {
          font-size: 1.5rem;
        }

        .alert-text {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        .alert-count {
          font-size: 1.2rem;
          font-weight: bold;
        }

        .alert-label {
          font-size: 0.8rem;
          opacity: 0.9;
        }

        .stock-alerts-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 2000;
        }

        .modal-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }

        .modal-content {
          background: white;
          border-radius: 12px;
          max-width: 600px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
        }

        .modal-header {
          padding: 20px;
          border-bottom: 1px solid #e5e7eb;
          text-align: center;
        }

        .modal-header h3 {
          margin: 0 0 8px 0;
          color: #1f2937;
          font-size: 1.5rem;
        }

        .modal-header p {
          margin: 0;
          color: #6b7280;
          font-size: 0.9rem;
        }

        .modal-body {
          padding: 20px;
        }

        .alert-section {
          margin-bottom: 30px;
        }

        .alert-title {
          margin-bottom: 15px;
          padding: 10px;
          border-radius: 8px;
          font-size: 1.1rem;
          font-weight: 600;
        }

        .alert-title.out-of-stock {
          background: #fef2f2;
          color: #dc2626;
          border: 1px solid #fecaca;
        }

        .alert-title.low-stock {
          background: #fffbeb;
          color: #d97706;
          border: 1px solid #fed7aa;
        }

        .products-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .product-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 15px;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }

        .product-item.out-of-stock {
          background: #fef2f2;
          border-color: #fecaca;
        }

        .product-item.low-stock {
          background: #fffbeb;
          border-color: #fed7aa;
        }

        .product-info h5 {
          margin: 0 0 5px 0;
          color: #1f2937;
        }

        .product-info p {
          margin: 0 0 2px 0;
          font-size: 0.9rem;
          color: #6b7280;
        }

        .product-actions {
          display: flex;
          gap: 10px;
        }

        .alert-summary {
          margin-top: 20px;
          padding: 15px;
          background: #f9fafb;
          border-radius: 8px;
          border: 1px solid #e5e7eb;
        }

        .summary-item {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
        }

        .summary-item:last-child {
          margin-bottom: 0;
        }

        .summary-label {
          font-weight: 600;
          color: #374151;
        }

        .summary-value {
          font-weight: bold;
        }

        .summary-value.out-of-stock {
          color: #dc2626;
        }

        .summary-value.low-stock {
          color: #d97706;
        }

        .modal-footer {
          padding: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
        }

        .btn {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.9rem;
        }

        .btn-primary {
          background: #3b82f6;
          color: white;
        }

        .btn-warning {
          background: #f59e0b;
          color: white;
        }

        .btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      `}</style>
    </>
  );
};

export default StockAlertManager; 