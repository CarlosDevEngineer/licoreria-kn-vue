import { createRouter, createWebHistory } from 'vue-router'
import { getSession } from '../lib/api'

import LoginView from '../views/LoginView.vue'
import AdminLayout from '../layouts/AdminLayout.vue'
import VendedorLayout from '../layouts/VendedorLayout.vue'
import DashboardRedirect from '../views/DashboardRedirect.vue'
import AdminDashboard from '../views/admin/AdminDashboard.vue'
import VendedorDashboard from '../views/vendedor/VendedorDashboard.vue'
import AdminProductos from '../views/admin/ProductosView.vue'
import AdminClientes from '../views/admin/ClientesView.vue'
import AdminProveedores from '../views/admin/ProveedoresView.vue'
import AdminVentas from '../views/admin/VentasView.vue'
import AdminNuevaVenta from '../views/admin/NuevaVentaView.vue'
import AdminUsuarios from '../views/admin/UsuariosView.vue'
import AdminReportes from '../views/admin/ReportesView.vue'
import VendedorProductos from '../views/vendedor/ProductosView.vue'
import VendedorClientes from '../views/vendedor/ClientesView.vue'
import VendedorVentas from '../views/vendedor/VentasView.vue'
import VendedorNuevaVenta from '../views/vendedor/NuevaVentaView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/login' },
    { path: '/login', component: LoginView, meta: { guest: true } },
    { path: '/dashboard', component: DashboardRedirect, meta: { auth: true } },
    {
      path: '/dashboard/admin',
      component: AdminLayout,
      meta: { auth: true, role: 'admin' },
      children: [
        { path: '', component: AdminDashboard },
        { path: 'nueva-venta', component: AdminNuevaVenta },
        { path: 'usuarios', component: AdminUsuarios },
        { path: 'clientes', component: AdminClientes },
        { path: 'productos', component: AdminProductos },
        { path: 'proveedores', component: AdminProveedores },
        { path: 'ventas', component: AdminVentas },
        { path: 'reportes', component: AdminReportes },
      ]
    },
    {
      path: '/dashboard/vendedor',
      component: VendedorLayout,
      meta: { auth: true, role: 'vendedor' },
      children: [
        { path: '', component: VendedorDashboard },
        { path: 'nueva-venta', component: VendedorNuevaVenta },
        { path: 'clientes', component: VendedorClientes },
        { path: 'productos', component: VendedorProductos },
        { path: 'ventas', component: VendedorVentas },
      ]
    },
    { path: '/:pathMatch(.*)*', redirect: '/login' }
  ]
})

router.beforeEach((to) => {
  const { token, rol } = getSession()
  if (to.meta.auth && !token) return '/login'
  if (to.meta.guest && token) return rol === 'admin' ? '/dashboard/admin' : '/dashboard/vendedor'
  if (to.meta.role && rol !== to.meta.role) {
    if (!token) return '/login'
    return rol === 'admin' ? '/dashboard/admin' : '/dashboard/vendedor'
  }
})

export default router
