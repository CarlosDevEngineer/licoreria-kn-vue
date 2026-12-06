<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { apiFetch, getSession } from '../../lib/api'
import { formatPrice } from '../../lib/format'

const router = useRouter()
const username = ref('')
const loading = ref(true)
const stats = ref({ clientes: 0, productos: 0, ventas: 0 })
const ventasData = ref([])
const bajoStock = ref([])
const maxVenta = ref(1)

onMounted(async () => {
  username.value = getSession().username || ''
  await fetchData()
})

async function fetchData() {
  try {
    const [clientes, productos, ventas] = await Promise.all([
      apiFetch('/clientes').catch(() => []),
      apiFetch('/productos').catch(() => []),
      apiFetch('/ventas').catch(() => []),
    ])
    const ventasArr = Array.isArray(ventas) ? ventas : []
    const productosArr = Array.isArray(productos) ? productos : []
    const completadas = ventasArr.filter(v => v.estado === 'completada')
    const activos = productosArr.filter(p => p.activo)
    stats.value = {
      clientes: Array.isArray(clientes) ? clientes.length : 0,
      productos: productosArr.length,
      ventas: completadas.length,
    }
    bajoStock.value = activos
      .map(p => ({ ...p, cajas: Math.floor(Number(p.stock_actual) / (Number(p.unidades_por_caja) || 1)) }))
      .filter(p => p.cajas <= 8)
      .sort((a,b)=>a.cajas-b.cajas).slice(0,8)
    const grouped = {}
    completadas.forEach(v => {
      const fecha = new Date(v.fecha_venta || v.fecha)
      if (isNaN(fecha.getTime())) return
      const key = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
      const ts = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime()
      if (!grouped[key]) grouped[key] = { name: key, ts, total: 0 }
      grouped[key].total += Number(v.total) || 0
    })
    ventasData.value = Object.values(grouped).sort((a,b)=>a.ts-b.ts).slice(-7)
    maxVenta.value = Math.max(1, ...ventasData.value.map(v=>v.total))
  } finally { loading.value = false }
}
const cards = [
  { title: 'Clientes', key: 'clientes', bg: 'bg-gray-600', href: '/dashboard/vendedor/clientes' },
  { title: 'Productos', key: 'productos', bg: 'bg-gray-500', href: '/dashboard/vendedor/productos' },
  { title: 'Ventas', key: 'ventas', bg: 'bg-gray-900', href: '/dashboard/vendedor/ventas' },
]
</script>
<template>
  <div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <template v-else>
      <h1 class="page-title">Panel de Vendedor</h1>
      <p class="page-sub">Bienvenido, {{ username }}</p>
      <div class="cards" style="grid-template-columns:repeat(3,minmax(0,1fr));">
        <div v-for="c in cards" :key="c.key" class="card clickable" @click="router.push(c.href)">
          <div class="card-icon" :class="c.bg"><span>{{ stats[c.key] }}</span></div>
          <h3>{{ c.title }}</h3>
        </div>
      </div>
      <div class="grid-2">
        <div class="panel">
          <h3>Ventas por Día</h3>
          <div v-if="ventasData.length" style="display:flex;align-items:flex-end;gap:12px;height:260px;padding-top:10px;">
            <div v-for="v in ventasData" :key="v.name" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;height:100%;">
              <div style="font-size:11px;color:#6b7280;">Bs {{ formatPrice(v.total) }}</div>
              <div style="width:100%;display:flex;align-items:flex-end;justify-content:center;flex:1;">
                <div :style="{width:'100%', maxWidth:'56px', height: Math.max(6, (v.total / maxVenta) * 180) + 'px', background:'#374151', borderRadius:'8px 8px 0 0'}"></div>
              </div>
              <div style="font-size:12px;color:#6b7280;">{{ v.name }}</div>
            </div>
          </div>
          <div v-else class="empty">Sin datos de ventas</div>
        </div>
        <div class="panel">
          <h3>Productos en bajo stock</h3>
          <div v-if="bajoStock.length" class="list">
            <div v-for="p in bajoStock" :key="p.producto_id" class="list-item">
              <div>
                <p class="name">{{ p.nombre }}</p>
                <p class="sub">{{ p.categoria || 'Sin categoría' }}</p>
              </div>
              <span :class="p.cajas === 0 ? 'pill-danger' : 'pill-warn'">{{ p.cajas }} caja{{ p.cajas !== 1 ? 's' : '' }}</span>
            </div>
          </div>
          <div v-else class="empty">Todos los productos tienen stock suficiente</div>
        </div>
      </div>
    </template>
  </div>
</template>
