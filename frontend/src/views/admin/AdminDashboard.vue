<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { apiFetch, getSession } from '../../lib/api'
import { formatPrice } from '../../lib/format'

const router = useRouter()
const username = ref('')
const loading = ref(true)
const stats = ref({ usuarios: 0, clientes: 0, productos: 0, ventas: 0 })
const ventasData = ref([])
const topProductos = ref([])
const bajoStock = ref([])
const maxVenta = ref(1)
const maxTop = ref(1)

onMounted(async () => {
  username.value = getSession().username || ''
  await fetchData()
})

async function fetchData() {
  try {
    const [usuarios, clientes, productos, ventas, topRes] = await Promise.all([
      apiFetch('/auth/users').catch(() => []),
      apiFetch('/clientes').catch(() => []),
      apiFetch('/productos').catch(() => []),
      apiFetch('/ventas').catch(() => []),
      apiFetch('/ventas/productos-mas-vendidos').catch(() => []),
    ])
    const ventasArr = Array.isArray(ventas) ? ventas : []
    const productosArr = Array.isArray(productos) ? productos : []
    const completadas = ventasArr.filter(v => v.estado === 'completada')
    const activos = productosArr.filter(p => p.activo)

    stats.value = {
      usuarios: Array.isArray(usuarios) ? usuarios.length : 0,
      clientes: Array.isArray(clientes) ? clientes.length : 0,
      productos: productosArr.length,
      ventas: completadas.length,
    }

    bajoStock.value = activos
      .map(p => ({ ...p, cajas: Math.floor(Number(p.stock_actual) / (Number(p.unidades_por_caja) || 1)) }))
      .filter(p => p.cajas <= 8)
      .sort((a, b) => a.cajas - b.cajas)
      .slice(0, 8)

    const top = (Array.isArray(topRes) ? topRes : []).slice(0, 8).map(p => {
      const uds = Number(p.total_unidades_vendidas) || 0
      const upc = Number(p.unidades_por_caja) || 1
      const cajas = Math.floor(uds / upc)
      return { name: p.nombre || 'Sin nombre', cajas, uds, upc }
    })
    topProductos.value = top
    maxTop.value = Math.max(1, ...top.map(t => t.cajas))

    const grouped = {}
    completadas.forEach(v => {
      const fecha = new Date(v.fecha_venta || v.fecha)
      if (isNaN(fecha.getTime())) return
      const key = fecha.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })
      const ts = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime()
      if (!grouped[key]) grouped[key] = { name: key, ts, total: 0 }
      grouped[key].total += Number(v.total) || 0
    })
    ventasData.value = Object.values(grouped).sort((a, b) => a.ts - b.ts).slice(-7)
    maxVenta.value = Math.max(1, ...ventasData.value.map(v => v.total))
  } finally {
    loading.value = false
  }
}

const cards = [
  { title: 'Usuarios', key: 'usuarios', bg: 'bg-gray-800', href: '/dashboard/admin/usuarios' },
  { title: 'Clientes', key: 'clientes', bg: 'bg-gray-600', href: '/dashboard/admin/clientes' },
  { title: 'Productos', key: 'productos', bg: 'bg-gray-500', href: '/dashboard/admin/productos' },
  { title: 'Ventas', key: 'ventas', bg: 'bg-gray-900', href: '/dashboard/admin/ventas' },
]
</script>

<template>
  <div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <template v-else>
      <div>
        <h1 class="page-title">Panel de Administrador</h1>
        <p class="page-sub">Bienvenido, {{ username }}</p>
      </div>

      <div class="cards">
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
          <h3>Productos más vendidos</h3>
          <div v-if="topProductos.length" style="display:flex;flex-direction:column;gap:10px;">
            <div v-for="p in topProductos" :key="p.name">
              <div style="display:flex;justify-content:space-between;font-size:12px;color:#374151;margin-bottom:4px;gap:8px;">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">{{ p.name }}</span>
                <span style="white-space:nowrap;color:#6b7280;">{{ p.cajas }} caja(s)</span>
              </div>
              <div style="height:10px;background:#e5e7eb;border-radius:9999px;overflow:hidden;">
                <div :style="{width: (p.cajas / maxTop * 100) + '%', height:'100%', background:'#374151', borderRadius:'9999px'}"></div>
              </div>
            </div>
          </div>
          <div v-else class="empty">No hay ventas registradas</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <h3>Tendencia de Ventas</h3>
          <div v-if="ventasData.length" style="height:260px; display:flex; align-items:flex-end;">
            <svg viewBox="0 0 600 220" style="width:100%; height:220px;">
              <line x1="40" y1="10" x2="40" y2="190" stroke="#e5e7eb" />
              <line x1="40" y1="190" x2="590" y2="190" stroke="#e5e7eb" />
              <polyline
                :points="ventasData.map((v,i)=> {
                  const x = 40 + (i * (540 / Math.max(1, ventasData.length - 1 || 1)));
                  const y = 190 - ((v.total / maxVenta) * 160);
                  return x + ',' + y;
                }).join(' ')"
                fill="none" stroke="#374151" stroke-width="3" />
              <g v-for="(v,i) in ventasData" :key="i">
                <circle :cx="40 + (i * (540 / Math.max(1, ventasData.length - 1 || 1)))" :cy="190 - ((v.total / maxVenta) * 160)" r="4" fill="#374151" />
                <text :x="40 + (i * (540 / Math.max(1, ventasData.length - 1 || 1)))" y="210" text-anchor="middle" font-size="11" fill="#6b7280">{{ v.name }}</text>
              </g>
            </svg>
          </div>
          <div v-else class="empty">Sin datos</div>
        </div>

        <div class="panel">
          <h3>Productos en bajo stock</h3>
          <div v-if="bajoStock.length" class="list">
            <div v-for="p in bajoStock" :key="p.producto_id" class="list-item">
              <div>
                <p class="name">{{ p.nombre }}</p>
                <p class="sub">{{ p.categoria || 'Sin categoría' }}<span v-if="p.marca"> · {{ p.marca }}</span></p>
              </div>
              <span :class="p.cajas === 0 ? 'pill-danger' : 'pill-warn'">{{ p.cajas }} caja{{ p.cajas !== 1 ? 's' : '' }}</span>
            </div>
          </div>
          <div v-else class="empty" style="height:200px;display:flex;align-items:center;justify-content:center;">Todos los productos tienen stock suficiente</div>
        </div>
      </div>
    </template>
  </div>
</template>
