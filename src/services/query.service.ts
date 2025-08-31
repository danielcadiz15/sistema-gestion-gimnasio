import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import firebaseService from './firebase.service';
import { User, Attendance, Product, Sale, GymConfig } from '../types';
import { validateDataSafe, UserSchema, AttendanceSchema, ProductSchema, SaleSchema } from '../utils/validation';

// Claves de caché
export const queryKeys = {
  users: ['users'] as const,
  attendance: ['attendance'] as const,
  products: ['products'] as const,
  sales: ['sales'] as const,
  gymConfig: ['gymConfig'] as const,
  user: (id: string) => ['users', id] as const,
  attendanceByUser: (userId: string) => ['attendance', 'user', userId] as const,
  productsByCategory: (category: string) => ['products', 'category', category] as const,
  salesByDate: (startDate: Date, endDate: Date) => ['sales', 'date', startDate, endDate] as const,
};

// Hooks para usuarios
export const useUsers = () => {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: async () => {
      const users = await firebaseService.getUsers();
      // Validar cada usuario
      const validatedUsers = users.map(user => {
        const result = validateDataSafe(UserSchema, user);
        if (!result.success) {
          console.warn('Usuario inválido:', result.errors, user);
          return null;
        }
        return result.data;
      }).filter(Boolean) as User[];
      
      return validatedUsers;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos
  });
};

export const useUser = (userId: string) => {
  return useQuery({
    queryKey: queryKeys.user(userId),
    queryFn: async () => {
      const users = await firebaseService.getUsers();
      const user = users.find(u => u.id === userId);
      if (!user) throw new Error('Usuario no encontrado');
      
      const result = validateDataSafe(UserSchema, user);
      if (!result.success) {
        throw new Error(`Usuario inválido: ${result.errors.join(', ')}`);
      }
      
      return result.data;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
};

// Hooks para asistencia
export const useAttendance = (startDate?: Date, endDate?: Date) => {
  return useQuery({
    queryKey: [...queryKeys.attendance, startDate, endDate],
    queryFn: async () => {
      const attendance = await firebaseService.getAttendance(startDate, endDate);
      // Validar cada registro de asistencia
      const validatedAttendance = attendance.map(att => {
        const result = validateDataSafe(AttendanceSchema, att);
        if (!result.success) {
          console.warn('Asistencia inválida:', result.errors, att);
          return null;
        }
        return result.data;
      }).filter(Boolean) as Attendance[];
      
      return validatedAttendance;
    },
    staleTime: 2 * 60 * 1000, // 2 minutos
    gcTime: 5 * 60 * 1000, // 5 minutos
  });
};

export const useAttendanceByUser = (userId: string) => {
  return useQuery({
    queryKey: queryKeys.attendanceByUser(userId),
    queryFn: async () => {
      const attendance = await firebaseService.getAttendance();
      const userAttendance = attendance.filter(att => att.userId === userId);
      
      const validatedAttendance = userAttendance.map(att => {
        const result = validateDataSafe(AttendanceSchema, att);
        if (!result.success) {
          console.warn('Asistencia inválida:', result.errors, att);
          return null;
        }
        return result.data;
      }).filter(Boolean) as Attendance[];
      
      return validatedAttendance;
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000,
  });
};

// Hooks para productos
export const useProducts = () => {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: async () => {
      const products = await firebaseService.getProducts();
      // Validar cada producto
      const validatedProducts = products.map(product => {
        const result = validateDataSafe(ProductSchema, product);
        if (!result.success) {
          console.warn('Producto inválido:', result.errors, product);
          return null;
        }
        return result.data;
      }).filter(Boolean) as Product[];
      
      return validatedProducts;
    },
    staleTime: 10 * 60 * 1000, // 10 minutos
    gcTime: 15 * 60 * 1000, // 15 minutos
  });
};

export const useProductsByCategory = (category: string) => {
  return useQuery({
    queryKey: queryKeys.productsByCategory(category),
    queryFn: async () => {
      const products = await firebaseService.getProducts();
      const categoryProducts = products.filter(p => p.category === category);
      
      const validatedProducts = categoryProducts.map(product => {
        const result = validateDataSafe(ProductSchema, product);
        if (!result.success) {
          console.warn('Producto inválido:', result.errors, product);
          return null;
        }
        return result.data;
      }).filter(Boolean) as Product[];
      
      return validatedProducts;
    },
    enabled: !!category,
    staleTime: 10 * 60 * 1000,
  });
};

// Hooks para ventas
export const useSales = (startDate?: Date, endDate?: Date) => {
  return useQuery({
    queryKey: queryKeys.salesByDate(startDate || new Date(0), endDate || new Date()),
    queryFn: async () => {
      const sales = await firebaseService.getSales(startDate, endDate);
      // Validar cada venta
      const validatedSales = sales.map(sale => {
        const result = validateDataSafe(SaleSchema, sale);
        if (!result.success) {
          console.warn('Venta inválida:', result.errors, sale);
          return null;
        }
        return result.data;
      }).filter(Boolean) as Sale[];
      
      return validatedSales;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos
  });
};

// Hooks para configuración del gimnasio
export const useGymConfig = () => {
  return useQuery({
    queryKey: queryKeys.gymConfig,
    queryFn: async () => {
      const config = await firebaseService.getGymConfig();
      if (!config) {
        throw new Error('Configuración del gimnasio no encontrada');
      }
      return config;
    },
    staleTime: 30 * 60 * 1000, // 30 minutos
    gcTime: 60 * 60 * 1000, // 1 hora
  });
};

// Mutaciones para crear/actualizar datos
export const useCreateUser = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (userData: Omit<User, 'id'>) => {
      const result = validateDataSafe(UserSchema, userData);
      if (!result.success) {
        throw new Error(`Datos de usuario inválidos: ${result.errors.join(', ')}`);
      }
      
      const userId = await firebaseService.createUser(userData);
      return { ...userData, id: userId };
    },
    onSuccess: () => {
      // Invalidar caché de usuarios
      queryClient.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, updates }: { userId: string; updates: Partial<User> }) => {
      await firebaseService.updateUser(userId, updates);
      return { id: userId, ...updates };
    },
    onSuccess: (updatedUser) => {
      // Actualizar caché específico del usuario
      queryClient.setQueryData(queryKeys.user(updatedUser.id), updatedUser);
      // Invalidar lista de usuarios
      queryClient.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
};

export const useCreateAttendance = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (attendanceData: Omit<Attendance, 'id'>) => {
      const result = validateDataSafe(AttendanceSchema, attendanceData);
      if (!result.success) {
        throw new Error(`Datos de asistencia inválidos: ${result.errors.join(', ')}`);
      }
      
      const attendanceId = await firebaseService.createAttendance(attendanceData);
      return { ...attendanceData, id: attendanceId };
    },
    onSuccess: (newAttendance) => {
      // Invalidar caché de asistencia
      queryClient.invalidateQueries({ queryKey: queryKeys.attendance });
      // Invalidar asistencia específica del usuario
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.attendanceByUser(newAttendance.userId) 
      });
    },
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (productData: Omit<Product, 'id'>) => {
      const result = validateDataSafe(ProductSchema, productData);
      if (!result.success) {
        throw new Error(`Datos de producto inválidos: ${result.errors.join(', ')}`);
      }
      
      const productId = await firebaseService.createProduct(productData);
      return { ...productData, id: productId };
    },
    onSuccess: (newProduct) => {
      // Invalidar caché de productos
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      // Invalidar productos por categoría
      queryClient.invalidateQueries({ 
        queryKey: queryKeys.productsByCategory(newProduct.category) 
      });
    },
  });
};

export const useCreateSale = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (saleData: Omit<Sale, 'id'>) => {
      const result = validateDataSafe(SaleSchema, saleData);
      if (!result.success) {
        throw new Error(`Datos de venta inválidos: ${result.errors.join(', ')}`);
      }
      
      const saleId = await firebaseService.createSale(saleData);
      return { ...saleData, id: saleId };
    },
    onSuccess: () => {
      // Invalidar caché de ventas
      queryClient.invalidateQueries({ queryKey: queryKeys.sales });
    },
  });
};

export const useUpdateGymConfig = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (configUpdates: Partial<GymConfig>) => {
      await firebaseService.updateGymConfig(configUpdates);
      return configUpdates;
    },
    onSuccess: () => {
      // Invalidar caché de configuración
      queryClient.invalidateQueries({ queryKey: queryKeys.gymConfig });
    },
  });
};

// Hook para estado de conexión
export const useConnectionStatus = () => {
  return useQuery({
    queryKey: ['connectionStatus'],
    queryFn: () => firebaseService.getConnectionStatus(),
    refetchInterval: 5000, // Verificar cada 5 segundos
    staleTime: 1000, // 1 segundo
  });
}; 