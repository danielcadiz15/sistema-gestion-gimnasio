import React, { useState, useEffect } from 'react';
import { Product, CartItem, Sale, User } from '../types';
import firebaseService from '../services/firebase.service';
import cashRegisterService from '../services/cashRegister.service';

interface POSProps {
  gymId: string;
  currentUser: any;
  addNotification?: (message: string, type?: string) => void;
  onClose?: () => void;
  onSuccess?: () => void;
}

const POSModule: React.FC<POSProps> = ({ gymId, currentUser, addNotification, onClose, onSuccess }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showProductModal, setShowProductModal] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);
  const [showSalesHistory, setShowSalesHistory] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [discount, setDiscount] = useState<number>(0);
  const [barcodeScanner, setBarcodeScanner] = useState<string>('');
  const [sales, setSales] = useState<Sale[]>([]);
  const [isOnline, setIsOnline] = useState(firebaseService.getConnectionStatus());
  const [showStudentSearch, setShowStudentSearch] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [students, setStudents] = useState<User[]>([]);

  useEffect(() => {
    // Establecer gymId en el servicio de Firebase
    firebaseService.setGymId(gymId);
    cashRegisterService.setGymId(gymId);
    
    loadProducts();
    loadSales();

    // Escuchar cambios de conexión
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [gymId]);

  const loadProducts = async () => {
    try {
      const productsList = await firebaseService.getProducts();
      
      if (productsList.length === 0) {
        // Crear productos iniciales si no existen
        const initialProducts = await createInitialProducts();
        setProducts(initialProducts);
      } else {
        setProducts(productsList);
      }
      
      // Extraer categorías únicas
      const uniqueCategories = Array.from(new Set(productsList.map(p => p.category)));
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Error cargando productos:', error);
    }
  };

  const loadSales = async () => {
    try {
      const salesList = await firebaseService.getSales();
      setSales(salesList);
    } catch (error) {
      console.error('Error cargando ventas:', error);
    }
  };

  const searchStudents = async (query: string) => {
    try {
      if (query.trim()) {
        const results = await cashRegisterService.searchStudents(query);
        setStudents(results);
      } else {
        setStudents([]);
      }
    } catch (error) {
      console.error('Error buscando alumnos:', error);
    }
  };

  const handleStudentSelect = (student: User) => {
    setSelectedStudent(student);
    setShowStudentSearch(false);
    // Pre-llenar información del cliente
    setCustomerInfo({
      name: student.name,
      email: student.email || '',
      phone: student.phone || ''
    });
  };

  const createInitialProducts = async (): Promise<Product[]> => {
    const initialProducts = [
      {
        name: 'Proteína Whey',
        price: 2500, // Precio final de venta
        stock: 15,
        category: 'Suplementos',
        barcode: '7890123456789',
        cost: 1800,
        description: 'Proteína en polvo sabor chocolate',
        minStock: 5,
        gymId: gymId
      },
      {
        name: 'Creatina',
        price: 1800, // Precio final de venta
        stock: 20,
        category: 'Suplementos',
        barcode: '7890123456790',
        cost: 1200,
        description: 'Creatina monohidrato 300g',
        minStock: 3,
        gymId: gymId
      },
      {
        name: 'Botella de Agua',
        price: 500, // Precio final de venta
        stock: 50,
        category: 'Accesorios',
        barcode: '7890123456791',
        cost: 200,
        description: 'Botella deportiva 750ml',
        minStock: 10,
        gymId: gymId
      },
      {
        name: 'Toalla Gym',
        price: 800, // Precio final de venta
        stock: 25,
        category: 'Accesorios',
        barcode: '7890123456792',
        cost: 400,
        description: 'Toalla deportiva microfibra',
        minStock: 5,
        gymId: gymId
      }
    ];

    const createdProducts: Product[] = [];
    
    for (const product of initialProducts) {
      const id = await firebaseService.createProduct(product);
      createdProducts.push({ ...product, id, gymId });
    }
    
    return createdProducts;
  };

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      addNotification?.('Producto sin stock', 'error');
      return;
    }

    const existingItem = cart.find(item => item.id === product.id);
    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        addNotification?.('No hay suficiente stock', 'error');
        return;
      }
      setCart(cart.map(item =>
        item.id === product.id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const removeFromCart = (productId: string) => {
    const existingItem = cart.find(item => item.id === productId);
    if (existingItem && existingItem.quantity > 1) {
      setCart(cart.map(item =>
        item.id === productId 
          ? { ...item, quantity: item.quantity - 1 }
          : item
      ));
    } else {
      setCart(cart.filter(item => item.id !== productId));
    }
  };

  const clearCart = () => {
    setCart([]);
  };

  const updateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const product = products.find(p => p.id === productId);
    if (product && newQuantity > product.stock) {
      addNotification?.('Cantidad mayor al stock disponible', 'error');
      return;
    }

    setCart(cart.map(item =>
      item.id === productId 
        ? { ...item, quantity: newQuantity }
        : item
    ));
  };

  const calculateTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discountAmount = subtotal * (discount / 100);
    const total = subtotal - discountAmount;

    return {
      subtotal,
      discountAmount,
      total
    };
  };

  const completeSale = async () => {
    if (cart.length === 0) {
      addNotification?.('El carrito está vacío', 'error');
      return;
    }

    try {
      const totals = calculateTotals();
      const sale: Omit<Sale, 'id'> = {
        items: cart,
        subtotal: totals.subtotal,
        tax: 0, // Sin IVA
        discount: totals.discountAmount,
        total: totals.total,
        timestamp: new Date().toISOString(),
        cashierId: currentUser.id,
        cashierName: currentUser.name,
        paymentMethod,
        gymId,
        ...(customerInfo.name && { customerName: customerInfo.name }),
        ...(customerInfo.email && { customerEmail: customerInfo.email }),
        ...(customerInfo.phone && { customerPhone: customerInfo.phone })
      };

      // Crear venta
      const saleId = await firebaseService.createSale(sale);

      // Registrar venta en la caja
      await cashRegisterService.registerSaleIncome({
        ...sale,
        id: saleId,
        items: cart
      });

      // Actualizar stock de productos
      for (const item of cart) {
        await firebaseService.updateProduct(item.id, {
          stock: item.stock - item.quantity
        });
      }

      // Recargar productos y ventas
      await loadProducts();
      await loadSales();

      // Verificar stock mínimo
      products.forEach(product => {
        const cartItem = cart.find(item => item.id === product.id);
        if (cartItem) {
          const newStock = product.stock - cartItem.quantity;
                  if (newStock <= product.minStock) {
          addNotification?.(`Stock bajo: ${product.name} (${newStock} unidades)`, 'warning');
        }
        }
      });

      // Limpiar carrito y formulario
      clearCart();
      setCustomerInfo({ name: '', email: '', phone: '' });
      setDiscount(0);
      setShowCheckoutModal(false);
      
      addNotification?.(`Venta completada: ${totals.total.toFixed(2)}`, 'success');
      
      // Notificar éxito si se está usando como modal
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error completando venta:', error);
      addNotification?.('Error al procesar la venta', 'error');
    }
  };

  const handleBarcodeScanner = (barcode: string) => {
    const product = products.find(p => p.barcode === barcode);
    if (product) {
      addToCart(product);
      addNotification?.(`Producto agregado: ${product.name}`, 'success');
    } else {
      addNotification?.('Producto no encontrado', 'error');
    }
    setBarcodeScanner('');
  };

  const deleteProduct = async (productId: string) => {
    if (!window.confirm('¿Está seguro de que desea eliminar este producto? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      await firebaseService.deleteProduct(productId);
      addNotification?.('Producto eliminado exitosamente', 'success');
      await loadProducts();
    } catch (error) {
      console.error('Error eliminando producto:', error);
      addNotification?.('Error al eliminar el producto', 'error');
    }
  };

  const saveProduct = async (productData: Partial<Product>) => {
    try {
      if (selectedProduct) {
        // Editar producto existente
        await firebaseService.updateProduct(selectedProduct.id, productData);
        addNotification?.(`Producto ${productData.name} actualizado`, 'success');
              } else {
          // Crear nuevo producto
          await firebaseService.createProduct({
            name: productData.name || '',
            price: productData.price || 0,
            stock: productData.stock || 0,
            category: productData.category || 'General',
            barcode: productData.barcode || '',
            cost: productData.cost || 0,
            description: productData.description || '',
            minStock: productData.minStock || 1,
            gymId
          });
          addNotification?.(`Producto ${productData.name} creado`, 'success');
        }
      
      await loadProducts();
      setShowProductModal(false);
      setSelectedProduct(null);
          } catch (error) {
        console.error('Error guardando producto:', error);
        addNotification?.('Error al guardar producto', 'error');
      }
  };

  // Filtrar productos
  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.barcode?.includes(searchTerm);
    return matchesCategory && matchesSearch;
  });

  const totals = calculateTotals();

  // Estilos
  const styles = {
    container: {
      display: 'flex',
      height: 'calc(100vh - 100px)',
      fontFamily: 'Arial, sans-serif'
    },
    leftPanel: {
      flex: 2,
      padding: '1rem',
      backgroundColor: '#f8fafc',
      borderRight: '1px solid #e2e8f0',
      overflowY: 'auto' as const
    },
    rightPanel: {
      flex: 1,
      padding: '1rem',
      backgroundColor: 'white',
      borderLeft: '1px solid #e2e8f0',
      display: 'flex',
      flexDirection: 'column' as const
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      marginBottom: '1rem',
      padding: '1rem',
      backgroundColor: 'white',
      borderRadius: '8px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    },
    searchBar: {
      width: '100%',
      padding: '0.75rem',
      fontSize: '1rem',
      border: '1px solid #d1d5db',
      borderRadius: '8px',
      marginBottom: '1rem'
    },
    categoryFilter: {
      display: 'flex',
      gap: '0.5rem',
      marginBottom: '1rem',
      flexWrap: 'wrap' as const
    },
    categoryButton: {
      padding: '0.5rem 1rem',
      border: '1px solid #d1d5db',
      borderRadius: '6px',
      backgroundColor: 'white',
      cursor: 'pointer',
      transition: 'all 0.2s',
      fontSize: '0.875rem'
    },
    activeCategoryButton: {
      backgroundColor: '#3b82f6',
      color: 'white',
      borderColor: '#3b82f6'
    },
    productsGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
      gap: '1rem'
    },
    productCard: {
      backgroundColor: 'white',
      padding: '1rem',
      borderRadius: '8px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      cursor: 'pointer',
      transition: 'all 0.2s',
      border: '1px solid #e2e8f0'
    },
    cartPanel: {
      backgroundColor: '#f8fafc',
      borderRadius: '8px',
      padding: '1rem',
      marginBottom: '1rem',
      flex: 1,
      overflowY: 'auto' as const
    },
    cartItem: {
      display: 'flex',
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: '0.75rem',
      backgroundColor: 'white',
      borderRadius: '6px',
      marginBottom: '0.5rem',
      border: '1px solid #e2e8f0'
    },
    cartSummary: {
      backgroundColor: 'white',
      padding: '1rem',
      borderRadius: '8px',
      border: '1px solid #e2e8f0'
    },
    button: {
      padding: '0.75rem 1rem',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      fontWeight: '600',
      transition: 'all 0.2s'
    },
    primaryButton: {
      backgroundColor: '#3b82f6',
      color: 'white'
    },
    secondaryButton: {
      backgroundColor: '#6b7280',
      color: 'white'
    },
    dangerButton: {
      backgroundColor: '#dc2626',
      color: 'white'
    },
    modal: {
      position: 'fixed' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      zIndex: 1000
    },
    modalContent: {
      backgroundColor: 'white',
      padding: '2rem',
      borderRadius: '12px',
      width: '90%',
      maxWidth: '500px',
      maxHeight: '90vh',
      overflow: 'auto' as const
    },
    input: {
      width: '100%',
      padding: '0.75rem',
      border: '1px solid #d1d5db',
      borderRadius: '6px',
      fontSize: '1rem',
      marginBottom: '1rem'
    },
    select: {
      width: '100%',
      padding: '0.75rem',
      border: '1px solid #d1d5db',
      borderRadius: '6px',
      fontSize: '1rem',
      marginBottom: '1rem'
    }
  };

  return (
    <div style={styles.container}>
      {/* Panel izquierdo - Productos */}
      <div style={styles.leftPanel}>
        <div style={styles.header}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>
              🛒 Punto de Venta
            </h2>
            {onClose && (
              <button
                onClick={onClose}
                style={{
                  ...styles.button,
                  backgroundColor: '#6b7280',
                  borderColor: '#6b7280',
                  color: 'white'
                }}
              >
                ✕ Cerrar
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <span style={{
              padding: '0.25rem 0.5rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              backgroundColor: isOnline ? '#dcfce7' : '#fef2f2',
              color: isOnline ? '#166534' : '#991b1b'
            }}>
              {isOnline ? '🟢 Online' : '🔴 Offline'}
            </span>
            <button
              onClick={() => {
                setSelectedProduct(null);
                setShowProductModal(true);
              }}
              style={{ ...styles.button, ...styles.primaryButton }}
            >
              ➕ Producto
            </button>
            <button
              onClick={() => setShowSalesHistory(true)}
              style={{ ...styles.button, ...styles.secondaryButton }}
            >
              📊 Historial
            </button>
          </div>
        </div>

        {/* Barra de búsqueda */}
        <input
          type="text"
          placeholder="🔍 Buscar productos o escanear código..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={styles.searchBar}
        />

        {/* Scanner de código de barras */}
        <input
          type="text"
          placeholder="📱 Escanear código de barras"
          value={barcodeScanner}
          onChange={(e) => setBarcodeScanner(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleBarcodeScanner(barcodeScanner);
            }
          }}
          style={{ ...styles.searchBar, marginBottom: '1rem' }}
        />

        {/* Filtros de categoría */}
        <div style={styles.categoryFilter}>
          <button
            onClick={() => setSelectedCategory('all')}
            style={{
              ...styles.categoryButton,
              ...(selectedCategory === 'all' ? styles.activeCategoryButton : {})
            }}
          >
            Todas
          </button>
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              style={{
                ...styles.categoryButton,
                ...(selectedCategory === category ? styles.activeCategoryButton : {})
              }}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Grid de productos */}
        <div style={styles.productsGrid}>
          {filteredProducts.map(product => (
            <div
              key={product.id}
              style={{
                ...styles.productCard,
                position: 'relative'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
              }}
            >
              {/* Botones de acción */}
              <div style={{
                position: 'absolute',
                top: '0.5rem',
                right: '0.5rem',
                display: 'flex',
                gap: '0.25rem'
              }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedProduct(product);
                    setShowProductModal(true);
                  }}
                  style={{
                    padding: '0.25rem',
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.75rem'
                  }}
                  title="Editar producto"
                >
                  ✏️
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteProduct(product.id);
                  }}
                  style={{
                    padding: '0.25rem',
                    backgroundColor: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.75rem'
                  }}
                  title="Eliminar producto"
                >
                  🗑️
                </button>
              </div>
              
              {/* Contenido del producto */}
              <div 
                style={{ cursor: 'pointer' }}
                onClick={() => addToCart(product)}
              >
              <div style={{ marginBottom: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 'bold' }}>
                  {product.name}
                </h3>
                <p style={{ margin: '0.25rem 0', fontSize: '0.875rem', color: '#6b7280' }}>
                  {product.description}
                </p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#059669' }}>
                  ${product.price.toFixed(2)}
                </span>
                <span style={{ 
                  fontSize: '0.875rem', 
                  color: product.stock <= product.minStock ? '#dc2626' : '#6b7280',
                  fontWeight: product.stock <= product.minStock ? 'bold' : 'normal'
                }}>
                  Stock: {product.stock}
                </span>
              </div>
              <div style={{ marginTop: '0.5rem' }}>
                <span style={{ 
                  fontSize: '0.75rem', 
                  padding: '0.25rem 0.5rem',
                  backgroundColor: '#f3f4f6',
                  borderRadius: '4px',
                  color: '#374151'
                }}>
                  {product.category}
                </span>
              </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Panel derecho - Carrito */}
      <div style={styles.rightPanel}>
        <div style={styles.cartPanel}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem', fontWeight: 'bold' }}>
            🛒 Carrito ({cart.length})
          </h3>
          
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>
              <p>Carrito vacío</p>
              <p style={{ fontSize: '0.875rem' }}>Agrega productos desde el panel izquierdo</p>
            </div>
          ) : (
            <div>
              {cart.map(item => (
                <div key={item.id} style={styles.cartItem}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 'bold' }}>
                      {item.name}
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>
                      ${item.price.toFixed(2)} c/u
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      style={{
                        ...styles.button,
                        ...styles.dangerButton,
                        padding: '0.25rem 0.5rem',
                        fontSize: '0.75rem'
                      }}
                    >
                      ➖
                    </button>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 0)}
                      style={{
                        width: '50px',
                        padding: '0.25rem',
                        textAlign: 'center',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px'
                      }}
                      min="1"
                      max={item.stock}
                    />
                    <button
                      onClick={() => addToCart(item)}
                      style={{
                        ...styles.button,
                        ...styles.primaryButton,
                        padding: '0.25rem 0.5rem',
                        fontSize: '0.75rem'
                      }}
                    >
                      ➕
                    </button>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontWeight: 'bold' }}>
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Resumen del carrito */}
        <div style={styles.cartSummary}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem', fontWeight: 'bold' }}>
            💰 Resumen
          </h3>
          
          {/* Descuento */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
              Descuento (%):
            </label>
            <input
              type="number"
              value={discount}
              onChange={(e) => setDiscount(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))}
              style={{ ...styles.input, marginBottom: 0 }}
              min="0"
              max="100"
            />
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span>Subtotal:</span>
              <span>${totals.subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: '#dc2626' }}>
                <span>Descuento ({discount}%):</span>
                <span>-${totals.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              fontSize: '1.25rem', 
              fontWeight: 'bold',
              borderTop: '2px solid #e2e8f0',
              paddingTop: '0.5rem',
              color: '#1f2937'
            }}>
              <span>Total a Pagar:</span>
              <span>${totals.total.toFixed(2)}</span>
            </div>
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={clearCart}
              style={{
                ...styles.button,
                ...styles.secondaryButton,
                flex: 1
              }}
              disabled={cart.length === 0}
            >
              🗑️ Limpiar
            </button>
            <button
              onClick={() => setShowCheckoutModal(true)}
              style={{
                ...styles.button,
                ...styles.primaryButton,
                flex: 2
              }}
              disabled={cart.length === 0}
            >
              💳 Finalizar Venta
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Checkout */}
      {showCheckoutModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
              Finalizar Venta
            </h3>
            
            {/* Búsqueda de Alumnos */}
            <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #dbeafe' }}>
              <h4 style={{ marginBottom: '0.5rem', color: '#1e40af' }}>🔍 Buscar Alumno (Opcional)</h4>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Buscar por nombre, código o DNI..."
                  value={studentSearchQuery}
                  onChange={(e) => {
                    setStudentSearchQuery(e.target.value);
                    searchStudents(e.target.value);
                  }}
                  style={{ ...styles.input, flex: 1 }}
                />
                <button
                  type="button"
                  onClick={() => setShowStudentSearch(true)}
                  style={{
                    ...styles.button,
                    backgroundColor: '#3b82f6',
                    color: 'white',
                    padding: '0.5rem 1rem'
                  }}
                >
                  Buscar
                </button>
              </div>
              
              {/* Alumno Seleccionado */}
              {selectedStudent && (
                <div style={{ padding: '0.75rem', backgroundColor: '#dbeafe', borderRadius: '6px', border: '1px solid #93c5fd' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 'bold', color: '#1e40af' }}>{selectedStudent.name}</div>
                      <div style={{ fontSize: '0.875rem', color: '#1e40af' }}>
                        Código: {selectedStudent.code} • 
                        {selectedStudent.plan === 'monthly' ? ` Días restantes: ${selectedStudent.remainingDays || 0}` : 
                         ` Cupones: ${selectedStudent.remainingCoupons || 0}`}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedStudent(null);
                        setCustomerInfo({ name: '', email: '', phone: '' });
                      }}
                      style={{ color: '#1e40af', fontSize: '1.25rem', cursor: 'pointer' }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ marginBottom: '0.5rem' }}>Información del Cliente (Opcional)</h4>
              <input
                type="text"
                placeholder="Nombre"
                value={customerInfo.name}
                onChange={(e) => setCustomerInfo({...customerInfo, name: e.target.value})}
                style={styles.input}
              />
              <input
                type="email"
                placeholder="Email"
                value={customerInfo.email}
                onChange={(e) => setCustomerInfo({...customerInfo, email: e.target.value})}
                style={styles.input}
              />
              <input
                type="tel"
                placeholder="Teléfono"
                value={customerInfo.phone}
                onChange={(e) => setCustomerInfo({...customerInfo, phone: e.target.value})}
                style={styles.input}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <h4 style={{ marginBottom: '0.5rem' }}>Método de Pago</h4>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card' | 'transfer')}
                style={styles.select}
              >
                <option value="cash">💵 Efectivo</option>
                <option value="card">💳 Tarjeta</option>
                <option value="transfer">🏦 Transferencia</option>
              </select>
            </div>

            <div style={{ 
              backgroundColor: '#f8fafc', 
              padding: '1rem', 
              borderRadius: '8px',
              marginBottom: '1rem'
            }}>
              <h4 style={{ margin: '0 0 0.5rem 0' }}>Resumen de la Venta</h4>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Total:</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
                  ${totals.total.toFixed(2)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => setShowCheckoutModal(false)}
                style={{
                  ...styles.button,
                  ...styles.secondaryButton,
                  flex: 1
                }}
              >
                Cancelar
              </button>
              <button
                onClick={completeSale}
                style={{
                  ...styles.button,
                  ...styles.primaryButton,
                  flex: 1
                }}
              >
                Confirmar Venta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Búsqueda de Alumnos */}
      {showStudentSearch && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.5rem', fontWeight: 'bold', color: '#1e40af' }}>
              🔍 Buscar Alumno
            </h3>
            
            <div style={{ marginBottom: '1rem' }}>
              <input
                type="text"
                placeholder="Buscar por nombre, código, DNI o email..."
                value={studentSearchQuery}
                onChange={(e) => {
                  setStudentSearchQuery(e.target.value);
                  searchStudents(e.target.value);
                }}
                style={styles.input}
              />
            </div>

            {/* Lista de Alumnos */}
            {students.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ marginBottom: '0.5rem', fontWeight: 'bold' }}>Alumnos encontrados:</h4>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {students.map(student => (
                    <div
                      key={student.id}
                      onClick={() => handleStudentSelect(student)}
                      style={{
                        padding: '0.75rem',
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px',
                        marginBottom: '0.5rem',
                        cursor: 'pointer',
                        backgroundColor: selectedStudent?.id === student.id ? '#dbeafe' : 'white',
                        borderColor: selectedStudent?.id === student.id ? '#3b82f6' : '#e5e7eb'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontWeight: 'bold' }}>{student.name}</div>
                          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                            Código: {student.code} • 
                            {student.plan === 'monthly' ? ` Días restantes: ${student.remainingDays || 0}` : 
                             ` Cupones: ${student.remainingCoupons || 0}`}
                          </div>
                        </div>
                        <div style={{
                          fontSize: '0.75rem',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          backgroundColor: student.status === 'active' ? '#dcfce7' : '#fef2f2',
                          color: student.status === 'active' ? '#166534' : '#dc2626'
                        }}>
                          {student.status === 'active' ? 'Activo' : 'Vencido'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Instrucciones */}
            {!selectedStudent && students.length === 0 && studentSearchQuery && (
              <div style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>
                No se encontraron alumnos con esa búsqueda
              </div>
            )}

            {!studentSearchQuery && !selectedStudent && (
              <div style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>
                Ingresa el nombre, código o DNI del alumno para comenzar
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => setShowStudentSearch(false)}
                style={{
                  ...styles.button,
                  ...styles.secondaryButton,
                  flex: 1
                }}
              >
                Cerrar
              </button>
              {selectedStudent && (
                <button
                  onClick={() => handleStudentSelect(selectedStudent)}
                  style={{
                    ...styles.button,
                    ...styles.primaryButton,
                    flex: 1
                  }}
                >
                  Seleccionar Alumno
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Producto */}
      {showProductModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
              {selectedProduct ? 'Editar Producto' : 'Nuevo Producto'}
            </h3>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.target as HTMLFormElement);
              
              saveProduct({
                name: formData.get('name') as string,
                price: parseFloat(formData.get('price') as string) || 0, // Precio final de venta
                cost: parseFloat(formData.get('cost') as string) || 0,
                stock: parseInt(formData.get('stock') as string) || 0,
                minStock: parseInt(formData.get('minStock') as string) || 1,
                category: formData.get('category') as string,
                barcode: formData.get('barcode') as string,
                description: formData.get('description') as string
              });
            }}>
              
              {/* Información del Producto */}
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                  📦 Información del Producto
                </h4>
                <input
                  name="name"
                  type="text"
                  placeholder="Nombre del producto"
                  defaultValue={selectedProduct?.name}
                  required
                  style={styles.input}
                />
                <input
                  name="description"
                  type="text"
                  placeholder="Descripción del producto"
                  defaultValue={selectedProduct?.description}
                  style={styles.input}
                />
                <select
                  name="category"
                  defaultValue={selectedProduct?.category || ''}
                  required
                  style={styles.select}
                  onChange={(e) => {
                    if (e.target.value === 'nueva') {
                      const newCategory = prompt('Ingrese el nombre de la nueva categoría:');
                      if (newCategory && !categories.includes(newCategory)) {
                        setCategories([...categories, newCategory]);
                        e.target.value = newCategory;
                      }
                    }
                  }}
                >
                  <option value="">Seleccionar categoría</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                  <option value="nueva">➕ Nueva categoría</option>
                </select>
                <input
                  name="barcode"
                  type="text"
                  placeholder="Código de barras (opcional)"
                  defaultValue={selectedProduct?.barcode}
                  style={styles.input}
                />
              </div>

              {/* Precio de Venta */}
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                  💰 Precio de Venta
                </h4>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#6b7280' }}>
                    Precio de venta *
                  </label>
                  <input
                    name="price"
                    type="number"
                    placeholder="0.00"
                    defaultValue={selectedProduct?.price}
                    required
                    step="0.01"
                    min="0"
                    style={styles.input}
                  />
                  <div style={{ 
                    backgroundColor: '#f0f9ff', 
                    padding: '0.5rem', 
                    borderRadius: '6px', 
                    border: '1px solid #0ea5e9',
                    marginTop: '0.5rem',
                    fontSize: '0.75rem',
                    color: '#0c4a6e'
                  }}>
                    💡 Este es el precio final que pagará el cliente
                  </div>
                </div>
              </div>

              {/* Costos y Stock */}
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#374151', marginBottom: '0.5rem' }}>
                  📊 Costos y Inventario
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      Costo por unidad *
                    </label>
                    <input
                      name="cost"
                      type="number"
                      placeholder="0.00"
                      defaultValue={selectedProduct?.cost}
                      required
                      step="0.01"
                      min="0"
                      style={styles.input}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      Stock inicial *
                    </label>
                    <input
                      name="stock"
                      type="number"
                      placeholder="0"
                      defaultValue={selectedProduct?.stock}
                      required
                      min="0"
                      style={styles.input}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.875rem', color: '#6b7280' }}>
                    Stock mínimo de alerta *
                  </label>
                  <input
                    name="minStock"
                    type="number"
                    placeholder="1"
                    defaultValue={selectedProduct?.minStock || 1}
                    required
                    min="1"
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowProductModal(false);
                    setSelectedProduct(null);
                  }}
                  style={{
                    ...styles.button,
                    ...styles.secondaryButton,
                    flex: 1
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    ...styles.button,
                    ...styles.primaryButton,
                    flex: 1
                  }}
                >
                  {selectedProduct ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Historial de Ventas */}
      {showSalesHistory && (
        <div style={styles.modal}>
          <div style={{...styles.modalContent, maxWidth: '800px'}}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.5rem', fontWeight: 'bold' }}>
              📊 Historial de Ventas
            </h3>
            
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Fecha</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Cliente</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Método</th>
                    <th style={{ padding: '0.75rem', textAlign: 'right' }}>Total</th>
                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.slice(0, 20).map(sale => (
                    <tr key={sale.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem' }}>
                        {new Date(sale.timestamp).toLocaleString('es-AR')}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        {sale.customerName || 'Cliente anónimo'}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        {sale.paymentMethod === 'cash' ? '💵 Efectivo' :
                         sale.paymentMethod === 'card' ? '💳 Tarjeta' : '🏦 Transfer'}
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: 'bold' }}>
                        ${sale.total.toFixed(2)}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{
                          padding: '0.25rem 0.5rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          backgroundColor: sale.syncStatus === 'synced' ? '#dcfce7' : '#fef3c7',
                          color: sale.syncStatus === 'synced' ? '#166534' : '#92400e'
                        }}>
                          {sale.syncStatus === 'synced' ? 'Sincronizado' : 'Pendiente'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '1.5rem' }}>
              <button
                onClick={() => setShowSalesHistory(false)}
                style={{
                  ...styles.button,
                  ...styles.secondaryButton,
                  width: '100%'
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default POSModule;