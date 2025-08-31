import React, { useState, useEffect } from 'react';
import { User, Product, CashTransaction } from '../types';
import firebaseService from '../services/firebase.service';

interface CashRegisterProps {
  gymId: string;
  onClose: () => void;
}

interface TransactionFormData {
  type: 'sale' | 'expense' | 'payment' | 'cupon_sale';
  amount: string;
  description: string;
  paymentMethod: 'cash' | 'card' | 'transfer';
  userId?: string;
  productId?: string;
  quantity?: string;
  
  // Campos específicos para venta de cupones
  cuponQuantity?: string;
  discountPercentage?: string;
  searchTerm?: string; // Campo para búsqueda de alumnos
}

const CashRegister: React.FC<CashRegisterProps> = ({ gymId, onClose }) => {
  // Precio base por cupón (configurable)
  const BASE_CUPON_PRICE = 10;
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'reports' | 'settings'>('dashboard');
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [transactionForm, setTransactionForm] = useState<TransactionFormData>({
    type: 'sale',
    amount: '',
    description: '',
    paymentMethod: 'cash',
    userId: '',
    productId: '',
    quantity: '1',
    cuponQuantity: '1',
    discountPercentage: '0',
    searchTerm: ''
  });
  const [users, setUsers] = useState<User[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<CashTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('today');

  useEffect(() => {
    loadData();
  }, [gymId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersData, productsData, transactionsData] = await Promise.all([
        firebaseService.getUsers(),
        firebaseService.getProducts(),
        firebaseService.getCashTransactions()
      ]);
      
      setUsers(usersData.filter(u => u.role === 'client'));
      setProducts(productsData);
      setTransactions(transactionsData);
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetTransactionForm = () => {
    setTransactionForm({
      type: 'sale',
      amount: '',
      description: '',
      paymentMethod: 'cash',
      userId: '',
      productId: '',
      quantity: '1',
      cuponQuantity: '1',
      discountPercentage: '0',
      searchTerm: ''
    });
  };

  const handleTransactionSubmit = async () => {
    if (!transactionForm.amount || !transactionForm.description) {
      alert('Por favor complete todos los campos obligatorios');
    }

    // Validaciones específicas para venta de cupones
    if (transactionForm.type === 'cupon_sale') {
      if (!transactionForm.userId) {
        alert('Debe seleccionar un alumno para la venta de cupones');
        return;
      }
      if (!transactionForm.cuponQuantity || parseInt(transactionForm.cuponQuantity) <= 0) {
        alert('Debe especificar una cantidad válida de cupones');
        return;
      }
    }

    try {
      let transactionData: any = {
        timestamp: new Date().toISOString(),
        cashierId: 'admin', // Por ahora hardcodeado, se puede mejorar después
        cashierName: 'Administrador',
        paymentMethod: transactionForm.paymentMethod,
        customerName: transactionForm.userId ? users.find(u => u.id === transactionForm.userId)?.name || '' : '',
        notes: '',
        gymId,
        cashBox: (transactionForm.paymentMethod === 'cash' ? 'cash' : 'mercadopago') as 'cash' | 'mercadopago',
        syncStatus: 'synced' as const
      };

      if (transactionForm.type === 'cupon_sale') {
        // Configuración para venta de cupones
        const cuponQuantity = parseInt(transactionForm.cuponQuantity || '1');
        const amount = parseFloat(transactionForm.amount || '0');
        const discountPercentage = parseFloat(transactionForm.discountPercentage || '0');
        
        const discountAmount = (amount * discountPercentage) / 100;
        const finalAmount = amount - discountAmount;
        
        transactionData = {
          ...transactionData,
          type: 'cupon_sale',
          amount: finalAmount,
          description: `Venta de ${cuponQuantity} cupones`,
          referenceId: transactionForm.userId,
          referenceType: 'cupon_sale',
          cuponQuantity,
          discountApplied: discountAmount,
          originalAmount: amount
        };
        
        // Actualizar cupones del alumno
        const user = users.find(u => u.id === transactionForm.userId);
        if (user) {
          const newCoupons = (user.remainingCoupons || 0) + cuponQuantity;
          await firebaseService.updateUser(user.id, {
            remainingCoupons: newCoupons,
            couponPurchaseDate: new Date().toISOString()
          });
        }
      } else {
        // Configuración para otros tipos de transacciones
        transactionData = {
          ...transactionData,
          type: (transactionForm.type === 'sale' ? 'sale_income' : 
                 transactionForm.type === 'payment' ? 'payment_income' : 'expense') as 'sale_income' | 'payment_income' | 'expense',
          amount: transactionForm.type === 'expense' ? -parseFloat(transactionForm.amount) : parseFloat(transactionForm.amount),
          description: transactionForm.description,
          referenceId: transactionForm.userId || transactionForm.productId || `manual_${Date.now()}`,
          referenceType: (transactionForm.type === 'sale' ? 'sale' : 
                         transactionForm.type === 'payment' ? 'payment' : 'gym_expense') as 'sale' | 'payment' | 'withdrawal' | 'gym_expense'
        };
      }

      await firebaseService.createCashTransaction(transactionData);
      setShowTransactionModal(false);
      setTransactionForm({
        type: 'sale',
        amount: '',
        description: '',
        paymentMethod: 'cash',
        userId: '',
        productId: '',
        quantity: '1',
        cuponQuantity: '1',
        discountPercentage: '0'
      });
      loadData();
    } catch (error) {
      console.error('Error creando transacción:', error);
      alert('Error al crear la transacción');
    }
  };

  const getFilteredTransactions = () => {
    let filtered = transactions;
    
    if (searchTerm) {
      filtered = filtered.filter(t => 
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.notes && t.notes.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (dateFilter === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      filtered = filtered.filter(t => new Date(t.timestamp) >= today);
    } else if (dateFilter === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      filtered = filtered.filter(t => new Date(t.timestamp) >= weekAgo);
    } else if (dateFilter === 'month') {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      filtered = filtered.filter(t => new Date(t.timestamp) >= monthAgo);
    }

    return filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const getDashboardStats = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayTransactions = transactions.filter(t => new Date(t.timestamp) >= today);
    
    const sales = todayTransactions.filter(t => t.type === 'sale_income');
    const expenses = todayTransactions.filter(t => t.type === 'expense');
    const payments = todayTransactions.filter(t => t.type === 'payment_income');
    
    const totalSales = sales.reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = Math.abs(expenses.reduce((sum, t) => sum + t.amount, 0));
    const totalPayments = payments.reduce((sum, t) => sum + t.amount, 0);
    const netIncome = totalSales + totalPayments - totalExpenses;
    
    return {
      totalSales,
      totalExpenses,
      totalPayments,
      netIncome,
      transactionCount: todayTransactions.length
    };
  };

  const stats = getDashboardStats();
  const filteredTransactions = getFilteredTransactions();

  if (loading) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10000
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <div style={{
            width: '3rem',
            height: '3rem',
            border: '2px solid #2563eb',
            borderTop: '2px solid transparent',
            borderRadius: '50%',
            margin: '0 auto 1rem auto',
            animation: 'spin 1s linear infinite'
          }}></div>
          <p style={{ margin: 0, color: '#374151' }}>Cargando módulo de caja...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 10000
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        width: '90%',
        maxWidth: '1200px',
        height: '80%',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '1.5rem',
          borderBottom: '1px solid #e5e7eb',
          backgroundColor: '#f8fafc'
        }}>
          <div>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', margin: 0, color: '#1f2937' }}>
              💰 Sistema de Caja
            </h1>
            <p style={{ margin: '0.25rem 0 0 0', color: '#6b7280' }}>
              Gestión completa de transacciones financieras
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              color: '#6b7280',
              fontSize: '1.5rem',
              fontWeight: 'bold',
              padding: '0.5rem',
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: '50%',
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #e5e7eb',
          backgroundColor: '#f1f5f9'
        }}>
          {[
            { id: 'dashboard', label: '📊 Dashboard', icon: '📊' },
            { id: 'transactions', label: '💳 Transacciones', icon: '💳' },
            { id: 'reports', label: '📈 Reportes', icon: '📈' },
            { id: 'settings', label: '⚙️ Configuración', icon: '⚙️' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '1rem 1.5rem',
                fontWeight: '500',
                border: 'none',
                backgroundColor: activeTab === tab.id ? 'white' : 'transparent',
                color: activeTab === tab.id ? '#2563eb' : '#6b7280',
                borderBottom: activeTab === tab.id ? '2px solid #2563eb' : 'none',
                cursor: 'pointer'
              }}
            >
              <span style={{ fontSize: '1.25rem' }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{
          flex: 1,
          padding: '1.5rem',
          overflowY: 'auto',
          backgroundColor: 'white'
        }}>
          {activeTab === 'dashboard' && (
            <DashboardView stats={stats} onNewTransaction={() => setShowTransactionModal(true)} />
          )}
          
          {activeTab === 'transactions' && (
            <TransactionsView
              transactions={filteredTransactions}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              dateFilter={dateFilter}
              setDateFilter={setDateFilter}
              onNewTransaction={() => setShowTransactionModal(true)}
            />
          )}
          
          {activeTab === 'reports' && (
            <ReportsView transactions={transactions} />
          )}
          
          {activeTab === 'settings' && (
            <SettingsView />
          )}
        </div>

        {/* Transaction Modal */}
        {showTransactionModal && (
          <TransactionModal
            form={transactionForm}
            setForm={setTransactionForm}
            users={users}
            products={products}
            onSubmit={handleTransactionSubmit}
            onClose={() => {
          setShowTransactionModal(false);
          resetTransactionForm();
        }}
          />
        )}
      </div>
    </div>
  );
};

// Componentes auxiliares
const DashboardView: React.FC<{ stats: any; onNewTransaction: () => void }> = ({ stats, onNewTransaction }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
        📊 Resumen Financiero
      </h2>
      <button
        onClick={onNewTransaction}
        style={{
          backgroundColor: '#2563eb',
          color: 'white',
          padding: '0.75rem 1.5rem',
          borderRadius: '8px',
          fontWeight: '500',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          cursor: 'pointer',
          fontSize: '0.875rem'
        }}
      >
        ➕ Nueva Transacción
      </button>
    </div>

    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
      gap: '1.5rem'
    }}>
      <div style={{
        background: 'linear-gradient(135deg, #4ade80, #16a34a)',
        color: 'white',
        padding: '1.5rem',
        borderRadius: '12px',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
          ${stats.totalSales.toLocaleString()}
        </div>
        <div style={{ color: '#dcfce7', fontSize: '0.875rem' }}>Ventas del Día</div>
      </div>
      
      <div style={{
        background: 'linear-gradient(135deg, #60a5fa, #2563eb)',
        color: 'white',
        padding: '1.5rem',
        borderRadius: '12px',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
          ${stats.totalPayments.toLocaleString()}
        </div>
        <div style={{ color: '#dbeafe', fontSize: '0.875rem' }}>Cuotas del Día</div>
      </div>
      
      <div style={{
        background: 'linear-gradient(135deg, #f87171, #dc2626)',
        color: 'white',
        padding: '1.5rem',
        borderRadius: '12px',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
          ${stats.totalExpenses.toLocaleString()}
        </div>
        <div style={{ color: '#fecaca', fontSize: '0.875rem' }}>Gastos del Día</div>
      </div>
      
      <div style={{
        background: 'linear-gradient(135deg, #a78bfa, #7c3aed)',
        color: 'white',
        padding: '1.5rem',
        borderRadius: '12px',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '1.875rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>
          ${stats.netIncome.toLocaleString()}
        </div>
        <div style={{ color: '#e9d5ff', fontSize: '0.875rem' }}>Ingreso Neto</div>
      </div>
    </div>

    <div style={{
      backgroundColor: 'white',
      padding: '1.5rem',
      borderRadius: '12px',
      border: '1px solid #e5e7eb',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
    }}>
      <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937', margin: '0 0 1rem 0' }}>
        📈 Actividad Reciente
      </h3>
      <div style={{ textAlign: 'center', color: '#6b7280', padding: '2rem 0' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📊</div>
        <p style={{ margin: 0 }}>Aquí se mostrarán las transacciones más recientes</p>
      </div>
    </div>
  </div>
);

const TransactionsView: React.FC<{
  transactions: CashTransaction[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  dateFilter: string;
  setDateFilter: (filter: string) => void;
  onNewTransaction: () => void;
}> = ({ transactions, searchTerm, setSearchTerm, dateFilter, setDateFilter, onNewTransaction }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
        💳 Transacciones
      </h2>
      <button
        onClick={onNewTransaction}
        style={{
          backgroundColor: '#2563eb',
          color: 'white',
          padding: '0.75rem 1.5rem',
          borderRadius: '8px',
          fontWeight: '500',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          cursor: 'pointer',
          fontSize: '0.875rem'
        }}
      >
        ➕ Nueva Transacción
      </button>
    </div>

    <div style={{ display: 'flex', gap: '1rem' }}>
      <div style={{ flex: 1 }}>
        <input
          type="text"
          placeholder="🔍 Buscar transacciones..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '0.75rem 1rem',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            fontSize: '0.875rem',
            backgroundColor: 'white'
          }}
        />
      </div>
      <select
        value={dateFilter}
        onChange={(e) => setDateFilter(e.target.value)}
        style={{
          padding: '0.75rem 1rem',
          border: '1px solid #d1d5db',
          borderRadius: '8px',
          fontSize: '0.875rem',
          backgroundColor: 'white',
          minWidth: '150px'
        }}
      >
        <option value="today">Hoy</option>
        <option value="week">Última Semana</option>
        <option value="month">Último Mes</option>
        <option value="all">Todas</option>
      </select>
    </div>

    <div style={{
      backgroundColor: 'white',
      borderRadius: '12px',
      border: '1px solid #e5e7eb',
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
    }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%' }}>
          <thead style={{ backgroundColor: '#f9fafb' }}>
            <tr>
              <th style={{
                padding: '1rem 1.5rem',
                textAlign: 'left',
                fontSize: '0.75rem',
                fontWeight: '500',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Fecha</th>
              <th style={{
                padding: '1rem 1.5rem',
                textAlign: 'left',
                fontSize: '0.75rem',
                fontWeight: '500',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Tipo</th>
              <th style={{
                padding: '1rem 1.5rem',
                textAlign: 'left',
                fontSize: '0.75rem',
                fontWeight: '500',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Descripción</th>
              <th style={{
                padding: '1rem 1.5rem',
                textAlign: 'left',
                fontSize: '0.75rem',
                fontWeight: '500',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Notas</th>
              <th style={{
                padding: '1rem 1.5rem',
                textAlign: 'left',
                fontSize: '0.75rem',
                fontWeight: '500',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Método</th>
              <th style={{
                padding: '1rem 1.5rem',
                textAlign: 'left',
                fontSize: '0.75rem',
                fontWeight: '500',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Monto</th>
            </tr>
          </thead>
          <tbody style={{ backgroundColor: 'white' }}>
            {transactions.map((transaction) => (
              <tr key={transaction.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{
                  padding: '1rem 1.5rem',
                  whiteSpace: 'nowrap',
                  fontSize: '0.875rem',
                  color: '#111827'
                }}>
                  {new Date(transaction.timestamp).toLocaleDateString('es-AR')}
                </td>
                <td style={{
                  padding: '1rem 1.5rem',
                  whiteSpace: 'nowrap'
                }}>
                  <span style={{
                    display: 'inline-flex',
                    padding: '0.25rem 0.5rem',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    borderRadius: '9999px',
                    backgroundColor: transaction.type === 'sale_income' ? '#dcfce7' :
                                   transaction.type === 'expense' ? '#fecaca' : '#dbeafe',
                    color: transaction.type === 'sale_income' ? '#166534' :
                           transaction.type === 'expense' ? '#dc2626' : '#1e40af'
                  }}>
                    {transaction.type === 'sale_income' ? 'Venta' :
                     transaction.type === 'expense' ? 'Gasto' : 'Cuota'}
                  </span>
                </td>
                <td style={{
                  padding: '1rem 1.5rem',
                  fontSize: '0.875rem',
                  color: '#111827'
                }}>{transaction.description}</td>
                <td style={{
                  padding: '1rem 1.5rem',
                  fontSize: '0.875rem',
                  color: '#6b7280'
                }}>{transaction.notes || '-'}</td>
                <td style={{
                  padding: '1rem 1.5rem',
                  fontSize: '0.875rem',
                  color: '#6b7280'
                }}>{transaction.paymentMethod}</td>
                <td style={{
                  padding: '1rem 1.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: transaction.type === 'expense' ? '#dc2626' : '#16a34a'
                }}>
                  ${Math.abs(transaction.amount).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);

const ReportsView: React.FC<{ transactions: CashTransaction[] }> = ({ transactions }) => {
  const [dateRange, setDateRange] = useState('week');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const getFilteredTransactions = () => {
    let filtered = transactions;
    
    // Filtro por fecha
    if (dateRange === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      filtered = filtered.filter(t => new Date(t.timestamp) >= today);
    } else if (dateRange === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      filtered = filtered.filter(t => new Date(t.timestamp) >= weekAgo);
    } else if (dateRange === 'month') {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      filtered = filtered.filter(t => new Date(t.timestamp) >= monthAgo);
    }

    // Filtro por categoría
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(t => t.notes?.includes(selectedCategory));
    }

    return filtered;
  };

  const getReportStats = () => {
    const filtered = getFilteredTransactions();
    
    const sales = filtered.filter(t => t.type === 'sale_income');
    const expenses = filtered.filter(t => t.type === 'expense');
    const payments = filtered.filter(t => t.type === 'payment_income');
    
    const totalSales = sales.reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = Math.abs(expenses.reduce((sum, t) => sum + t.amount, 0));
    const totalPayments = payments.reduce((sum, t) => sum + t.amount, 0);
    const netIncome = totalSales + totalPayments - totalExpenses;
    
    const avgTransaction = filtered.length > 0 ? (totalSales + totalPayments) / filtered.length : 0;
    
    return {
      totalSales,
      totalExpenses,
      totalPayments,
      netIncome,
      transactionCount: filtered.length,
      avgTransaction
    };
  };

  const getTopProducts = () => {
    const sales = transactions.filter(t => t.type === 'sale_income');
    const productSales: { [key: string]: number } = {};
    
    sales.forEach(sale => {
      const productName = sale.description.split(' - ')[1] || sale.description;
      productSales[productName] = (productSales[productName] || 0) + sale.amount;
    });
    
    return Object.entries(productSales)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([name, amount]) => ({ name, amount }));
  };

  const stats = getReportStats();
  const topProducts = getTopProducts();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
        📈 Reportes Financieros
      </h2>

      {/* Filtros */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '0.875rem'
          }}
        >
          <option value="today">Hoy</option>
          <option value="week">Última Semana</option>
          <option value="month">Último Mes</option>
          <option value="all">Todo el Período</option>
        </select>
        
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            padding: '0.5rem 1rem',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '0.875rem'
          }}
        >
          <option value="all">Todas las Categorías</option>
          <option value="Suplementos">Suplementos</option>
          <option value="Accesorios">Accesorios</option>
          <option value="Cuotas">Cuotas</option>
          <option value="Gastos">Gastos</option>
        </select>
      </div>

      {/* Estadísticas principales */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem'
      }}>
        <div style={{
          padding: '1.5rem',
          backgroundColor: '#f0f9ff',
          borderRadius: '8px',
          border: '1px solid #0ea5e9',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#0c4a6e' }}>
            ${stats.totalSales.toLocaleString()}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#0369a1' }}>Total Ventas</div>
        </div>
        
        <div style={{
          padding: '1.5rem',
          backgroundColor: '#fef3c7',
          borderRadius: '8px',
          border: '1px solid #f59e0b',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#92400e' }}>
            ${stats.totalPayments.toLocaleString()}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#d97706' }}>Total Cuotas</div>
        </div>
        
        <div style={{
          padding: '1.5rem',
          backgroundColor: '#fecaca',
          borderRadius: '8px',
          border: '1px solid #ef4444',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#dc2626' }}>
            ${stats.totalExpenses.toLocaleString()}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#b91c1c' }}>Total Gastos</div>
        </div>
        
        <div style={{
          padding: '1.5rem',
          backgroundColor: '#dcfce7',
          borderRadius: '8px',
          border: '1px solid #22c55e',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#166534' }}>
            ${stats.netIncome.toLocaleString()}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#16a34a' }}>Ingreso Neto</div>
        </div>
      </div>

      {/* Gráfico de productos más vendidos */}
      <div style={{
        backgroundColor: 'white',
        padding: '1.5rem',
        borderRadius: '8px',
        border: '1px solid #e5e7eb'
      }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem', color: '#374151' }}>
          🏆 Productos Más Vendidos
        </h3>
        {topProducts.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {topProducts.map((product, index) => (
              <div key={product.name} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.75rem',
                backgroundColor: index === 0 ? '#fef3c7' : '#f8fafc',
                borderRadius: '6px',
                border: index === 0 ? '1px solid #f59e0b' : '1px solid #e5e7eb'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '1.25rem' }}>
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`}
                  </span>
                  <span style={{ fontWeight: '500' }}>{product.name}</span>
                </div>
                <span style={{ fontWeight: 'bold', color: '#059669' }}>
                  ${product.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', color: '#6b7280', padding: '2rem' }}>
            No hay datos de ventas para mostrar
          </div>
        )}
      </div>

      {/* Resumen de transacciones */}
      <div style={{
        backgroundColor: 'white',
        padding: '1.5rem',
        borderRadius: '8px',
        border: '1px solid #e5e7eb'
      }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '1rem', color: '#374151' }}>
          📊 Resumen de Transacciones
        </h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#374151' }}>
              {stats.transactionCount}
            </div>
            <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Total Transacciones</div>
          </div>
          
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#374151' }}>
              ${stats.avgTransaction.toFixed(2)}
            </div>
            <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Promedio por Transacción</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SettingsView: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
    <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#1f2937', margin: 0 }}>
      ⚙️ Configuración de Caja
    </h2>
    <div style={{ textAlign: 'center', color: '#6b7280', padding: '4rem 0' }}>
      <div style={{ fontSize: '3.75rem', marginBottom: '1rem' }}>⚙️</div>
      <p style={{ fontSize: '1.25rem', margin: '0 0 0.5rem 0' }}>Configuración en desarrollo</p>
      <p style={{ fontSize: '0.875rem', margin: 0 }}>Próximamente: métodos de pago, categorías personalizadas y permisos</p>
    </div>
  </div>
);

const TransactionModal: React.FC<{
  form: TransactionFormData;
  setForm: (form: TransactionFormData) => void;
  users: User[];
  products: Product[];
  onSubmit: () => void;
  onClose: () => void;
}> = ({ form, setForm, users, products, onSubmit, onClose }) => (
  <div style={{
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10000
  }}>
    <div style={{
      backgroundColor: 'white',
      borderRadius: '12px',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      width: '90%',
      maxWidth: '600px',
      maxHeight: '90vh',
      overflowY: 'auto'
    }}>
      <div style={{
        padding: '1.5rem',
        borderBottom: '1px solid #e5e7eb',
        backgroundColor: '#f8fafc'
      }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', margin: 0, color: '#1f2937' }}>
          💰 Nueva Transacción
        </h3>
        <p style={{ margin: '0.5rem 0 0 0', color: '#6b7280', fontSize: '0.875rem' }}>
          Complete los detalles de la transacción
        </p>
      </div>

      <div style={{ padding: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
              Tipo de Transacción
            </label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as any })}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '0.875rem',
                backgroundColor: 'white'
              }}
            >
              <option value="sale">Venta de Producto</option>
              <option value="cupon_sale">Venta de Cupones</option>
              <option value="expense">Gasto</option>
              <option value="payment">Pago de Cuota</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
              Método de Pago
            </label>
            <select
              value={form.paymentMethod}
              onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as any })}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '0.875rem',
                backgroundColor: 'white'
              }}
            >
              <option value="cash">Efectivo</option>
              <option value="card">Tarjeta</option>
              <option value="transfer">Transferencia</option>
            </select>
          </div>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
            Monto *
          </label>
          <input
            type="number"
            step="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '0.875rem',
              backgroundColor: 'white'
            }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
            Descripción *
          </label>
          <input
            type="text"
            placeholder="Descripción de la transacción"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '0.875rem',
              backgroundColor: 'white'
            }}
          />
        </div>



        {/* Campos específicos para venta de cupones */}
        {form.type === 'cupon_sale' && (
          <>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                Alumno *
              </label>
              
              {/* Campo de búsqueda */}
              <input
                type="text"
                placeholder="Escribe las primeras letras del nombre del alumno..."
                value={form.searchTerm || ''}
                onChange={(e) => {
                  const searchTerm = e.target.value;
                  setForm({ ...form, searchTerm, userId: '' }); // Limpiar selección al buscar
                }}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  backgroundColor: 'white',
                  marginBottom: '0.5rem'
                }}
              />
              
              {/* Lista filtrada de alumnos */}
              <div style={{
                maxHeight: '200px',
                overflowY: 'auto',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                backgroundColor: 'white'
              }}>
                {(() => {
                  // Filtrar usuarios por término de búsqueda
                  const filteredUsers = users.filter(user => {
                    if (!form.searchTerm || form.searchTerm.length < 1) return false;
                    return user.name.toLowerCase().includes(form.searchTerm.toLowerCase()) ||
                           user.code.toLowerCase().includes(form.searchTerm.toLowerCase()) ||
                           (user.dni && user.dni.toLowerCase().includes(form.searchTerm.toLowerCase()));
                  });
                  
                  if (filteredUsers.length === 0 && form.searchTerm) {
                    return (
                      <div style={{ padding: '0.75rem', color: '#6b7280', textAlign: 'center', fontSize: '0.875rem' }}>
                        No se encontraron alumnos con "{form.searchTerm}"
                      </div>
                    );
                  }
                  
                  return filteredUsers.map(user => (
                    <div
                      key={user.id}
                      onClick={() => setForm({ ...form, userId: user.id, searchTerm: user.name })}
                      style={{
                        padding: '0.75rem',
                        cursor: 'pointer',
                        borderBottom: '1px solid #f3f4f6',
                        backgroundColor: form.userId === user.id ? '#dbeafe' : 'white',
                        color: form.userId === user.id ? '#1e40af' : '#374151',
                        fontWeight: form.userId === user.id ? '600' : 'normal',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                      onMouseEnter={(e) => {
                        if (form.userId !== user.id) {
                          e.currentTarget.style.backgroundColor = '#f9fafb';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (form.userId !== user.id) {
                          e.currentTarget.style.backgroundColor = 'white';
                        }
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: '500' }}>{user.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                          Código: {user.code} | Cupones: {user.remainingCoupons || 0}
                        </div>
                      </div>
                      {user.discountPercentage && user.discountPercentage > 0 && (
                        <div style={{
                          backgroundColor: '#fef3c7',
                          color: '#92400e',
                          padding: '0.25rem 0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: '600'
                        }}>
                          {user.discountPercentage}% desc.
                        </div>
                      )}
                    </div>
                  ));
                })()}
              </div>
              
              {/* Mostrar alumno seleccionado */}
              {form.userId && (
                <div style={{
                  marginTop: '0.5rem',
                  padding: '0.5rem',
                  backgroundColor: '#f0f9ff',
                  border: '1px solid #0ea5e9',
                  borderRadius: '6px',
                  fontSize: '0.875rem'
                }}>
                  ✅ Alumno seleccionado: <strong>{users.find(u => u.id === form.userId)?.name}</strong>
                </div>
              )}
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                Cantidad de Cupones *
              </label>
              <input
                type="number"
                min="1"
                placeholder="Ingrese cantidad de cupones"
                value={form.cuponQuantity || ''}
                onChange={(e) => setForm({ ...form, cuponQuantity: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  backgroundColor: 'white'
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                Descuento del Alumno (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                placeholder="0"
                value={form.discountPercentage || '0'}
                onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  backgroundColor: 'white'
                }}
              />
            </div>

            {/* Resumen de la venta de cupones */}
            {form.userId && form.cuponQuantity && (
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <h4 style={{ fontSize: '1rem', fontWeight: '600', margin: '0 0 0.5rem 0', color: '#374151' }}>
                  📊 Resumen de Venta
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.5rem', fontSize: '0.875rem' }}>
                  <div>
                    <span style={{ color: '#6b7280' }}>Cupones:</span>
                    <span style={{ fontWeight: '600', marginLeft: '0.5rem' }}>{form.cuponQuantity}</span>
                  </div>
                  <div>
                    <span style={{ color: '#6b7280' }}>Monto total:</span>
                    <span style={{ fontWeight: '600', marginLeft: '0.5rem' }}>
                      ${form.amount || '0.00'}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: '#6b7280' }}>Descuento:</span>
                    <span style={{ fontWeight: '600', marginLeft: '0.5rem', color: '#dc2626' }}>
                      -${((parseFloat(form.amount || '0') * parseFloat(form.discountPercentage || '0')) / 100).toFixed(2)}
                    </span>
                  </div>
                  <div style={{ gridColumn: '1 / -1', borderTop: '1px solid #e5e7eb', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                    <span style={{ color: '#374151', fontWeight: '600' }}>Total a pagar:</span>
                    <span style={{ fontWeight: '700', marginLeft: '0.5rem', color: '#059669', fontSize: '1.1rem' }}>
                      ${((parseFloat(form.amount || '0')) * (1 - parseFloat(form.discountPercentage || '0') / 100)).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {form.type === 'sale' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                Producto
              </label>
              <select
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  backgroundColor: 'white'
                }}
              >
                <option value="">Seleccionar producto</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>{product.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
                Cantidad
              </label>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '0.875rem',
                  backgroundColor: 'white'
                }}
              />
            </div>
          </div>
        )}

        {form.type === 'payment' && (
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#374151', fontSize: '0.875rem' }}>
              Alumno
            </label>
            <select
              value={form.userId}
              onChange={(e) => setForm({ ...form, userId: e.target.value })}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '0.875rem',
                backgroundColor: 'white'
              }}
            >
              <option value="">Seleccionar alumno</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>{user.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div style={{
        padding: '1.5rem',
        borderTop: '1px solid #e5e7eb',
        backgroundColor: '#f8fafc',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.75rem'
      }}>
        <button
          onClick={onClose}
          style={{
            padding: '0.75rem 1.5rem',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            backgroundColor: 'white',
            color: '#374151',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: 'pointer'
          }}
        >
          ❌ Cancelar
        </button>
        <button
          onClick={onSubmit}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: 'pointer'
          }}
        >
          💾 Crear Transacción
        </button>
      </div>
    </div>
  </div>
);

export default CashRegister;
