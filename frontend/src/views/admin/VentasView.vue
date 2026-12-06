<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import { formatPrice, formatDate } from '../../lib/format'

const ventas = ref([])
const loading = ref(true)
const filtro = ref('')
const page = ref(1)

onMounted(fetchVentas)
async function fetchVentas(){
  loading.value=true
  try { ventas.value = await apiFetch('/ventas') || [] } catch { ventas.value=[] } finally { loading.value=false }
}
const filtradas = computed(() => {
  const q = filtro.value.toLowerCase().trim()
  if(!q) return ventas.value
  return ventas.value.filter(v => String(v.venta_id).includes(q) || (v.cliente_nombre||'').toLowerCase().includes(q) || (v.usuario_nombre||'').toLowerCase().includes(q) || (v.estado||'').toLowerCase().includes(q))
})
const itemsPorPagina=10
const totalPaginas=computed(()=>Math.max(1,Math.ceil(filtradas.value.length/itemsPorPagina)))
const dataPaginada=computed(()=>filtradas.value.slice((page.value-1)*itemsPorPagina,page.value*itemsPorPagina))
</script>
<template>
  <div>
    <div class="toolbar">
      <h1 class="page-title" style="margin:0">Ventas</h1>
    </div>
    <div style="margin-bottom:1rem;"><input class="search" v-model="filtro" @input="page=1" placeholder="Buscar por cliente, vendedor, estado o #" /></div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Vendedor</th><th>Total</th><th>Estado</th></tr></thead>
        <tbody>
          <tr v-for="v in dataPaginada" :key="v.venta_id">
            <td>{{ v.venta_id }}</td>
            <td>{{ formatDate(v.fecha_venta || v.fecha) }}</td>
            <td>{{ v.cliente_nombre || 'Consumidor final' }}</td>
            <td>{{ v.usuario_nombre || '-' }}</td>
            <td>Bs {{ formatPrice(v.total) }}</td>
            <td><span class="badge" :class="v.estado==='completada' ? 'badge-green' : 'badge-gray'">{{ v.estado || '-' }}</span></td>
          </tr>
          <tr v-if="dataPaginada.length===0"><td colspan="6" class="empty">No hay ventas</td></tr>
        </tbody>
      </table>
      <div v-if="totalPaginas>1" class="pagination">
        <span class="muted" style="font-size:.875rem">{{ (page-1)*itemsPorPagina + 1 }}-{{ Math.min(page*itemsPorPagina, filtradas.length) }} de {{ filtradas.length }}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="page-btn" :disabled="page===1" @click="page--">‹</button>
          <button class="page-btn" :disabled="page===totalPaginas" @click="page++">›</button>
        </div>
      </div>
    </div>
  </div>
</template>
