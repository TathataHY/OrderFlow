import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'OrderFlow — Dashboard',
    loadComponent: () => import('./pages/dashboard-page.component').then((m) => m.DashboardPageComponent)
  },
  {
    path: 'products',
    title: 'OrderFlow — Products',
    loadComponent: () => import('./pages/products-page.component').then((m) => m.ProductsPageComponent)
  },
  {
    path: 'orders',
    title: 'OrderFlow — Orders',
    loadComponent: () => import('./pages/orders-page.component').then((m) => m.OrdersPageComponent)
  },
  {
    path: 'orders/:id',
    title: 'OrderFlow — Order',
    loadComponent: () => import('./pages/order-detail-page.component').then((m) => m.OrderDetailPageComponent)
  },
  {
    path: 'customers',
    title: 'OrderFlow — Customers',
    loadComponent: () => import('./pages/customers-page.component').then((m) => m.CustomersPageComponent)
  },
  {
    path: 'customers/:id',
    title: 'OrderFlow — Customer',
    loadComponent: () => import('./pages/customer-detail-page.component').then((m) => m.CustomerDetailPageComponent)
  },
  {
    path: 'shipments',
    title: 'OrderFlow — Shipments',
    loadComponent: () => import('./pages/shipments-page.component').then((m) => m.ShipmentsPageComponent)
  },
  {
    path: 'carriers',
    title: 'OrderFlow — Carriers',
    loadComponent: () => import('./pages/carriers-page.component').then((m) => m.CarriersPageComponent)
  },
  {
    path: 'login',
    title: 'OrderFlow — Login',
    loadComponent: () => import('./pages/login-page.component').then((m) => m.LoginPageComponent)
  },
  { path: '**', redirectTo: '' }
];
