<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import { formatPrice } from '../../lib/format'

const productos = ref([])
const loading = ref(true)
const busqueda = ref('')
const page = ref(1)

onMounted(async () => {
  try { productos.value = await apiFetch('/productos') || [] } catch { productos.value = [] } finally { loading.value = false }
})

function formatStock(p) {
  const uds = Number(p.unidades_por_caja) || 1
  const total = Number(p.stock_actual) || 0
  const cajas = Math.floor(total / uds)
  const sueltas = total % uds
  return sueltas > 0 ? `${cajas} caja${cajas!==1?'s':''} | ${sueltas} und` : `${cajas} caja${cajas!==1?'s':''}`
}

const filtrados = computed(() => {
  const q = busqueda.value.toLowerCase().trim()
  if (!q) return productos.value
  return productos.value.filter(p => (p.nombre||'').toLowerCase().includes(q) || (p.codigo||'').toLowerCase().includes(q) || (p.categoria||'').toLowerCase().includes(q))
})
const itemsPorPagina = 10
const totalPaginas = computed(() => Math.max(1, Math.ceil(filtrados.value.length/itemsPorPagina)))
const dataPaginada = computed(() => filtrados.value.slice((page.value-1)*itemsPorPagina, page.value*itemsPorPagina))
</script>
<template>
  <div>
    <div class="toolbar"><h1 class="page-title" style="margin:0">Productos</h1></div>
    <div style="margin-bottom:1rem;"><input class="search" v-model="busqueda" @input="page=1" placeholder="Buscar por código, nombre o categoría..." /></div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th></th><th>Código</th><th>Nombre</th><th>Categoría</th><th>Stock (Caja)</th><th>Precio</th><th>Estado</th></tr></thead>
        <tbody>
          <tr v-for="(p, idx) in dataPaginada" :key="p.producto_id">
            <td>{{ (page-1)*itemsPorPagina + idx + 1 }}</td>
            <td>{{ p.codigo || `PR-${String(p.producto_id).padStart(4,'0')}` }}</td>
            <td>{{ p.nombre }}</td>
            <td>{{ p.categoria || '-' }}</td>
            <td><span :class="Math.floor(Number(p.stock_actual)/(Number(p.unidades_por_caja)||1)) <= 8 ? 'low-stock' : ''">{{ formatStock(p) }}</span></td>
            <td>Bs {{ formatPrice(p.precio_venta) }}</td>
            <td><span class="badge" :class="p.activo ? 'badge-green' : 'badge-gray'">{{ p.activo ? 'Activo' : 'Inactivo' }}</span></td>
          </tr>
          <tr v-if="dataPaginada.length===0"><td colspan="7" class="empty">No se encontraron productos</td></tr>
        </tbody>
      </table>
      <div v-if="totalPaginas>1" class="pagination">
        <span class="muted" style="font-size:.875rem">{{ (page-1)*itemsPorPagina + 1 }}-{{ Math.min(page*itemsPorPagina, filtrados.length) }} de {{ filtrados.length }}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="page-btn" :disabled="page===1" @click="page--">‹</button>
          <button class="page-btn" :disabled="page===totalPaginas" @click="page++">›</button>
        </div>
      </div>
    </div>
  </div>
</template>
