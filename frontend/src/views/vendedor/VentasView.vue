<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import { formatPrice, formatDate } from '../../lib/format'

const ventas = ref([])
const loading = ref(true)
const page = ref(1)

onMounted(async () => {
  try { ventas.value = await apiFetch('/ventas') || [] } catch { ventas.value = [] } finally { loading.value = false }
})
const itemsPorPagina=10
const totalPaginas=computed(()=>Math.max(1,Math.ceil(ventas.value.length/itemsPorPagina)))
const dataPaginada=computed(()=>ventas.value.slice((page.value-1)*itemsPorPagina,page.value*itemsPorPagina))
</script>
<template>
  <div>
    <div class="toolbar"><h1 class="page-title" style="margin:0">Mis Ventas</h1></div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Estado</th></tr></thead>
        <tbody>
          <tr v-for="v in dataPaginada" :key="v.venta_id">
            <td>{{ v.venta_id }}</td>
            <td>{{ formatDate(v.fecha_venta || v.fecha) }}</td>
            <td>{{ v.cliente_nombre || 'Consumidor final' }}</td>
            <td>Bs {{ formatPrice(v.total) }}</td>
            <td><span class="badge" :class="v.estado==='completada' ? 'badge-green' : 'badge-gray'">{{ v.estado || '-' }}</span></td>
          </tr>
          <tr v-if="dataPaginada.length===0"><td colspan="5" class="empty">No hay ventas</td></tr>
        </tbody>
      </table>
      <div v-if="totalPaginas>1" class="pagination">
        <span class="muted" style="font-size:.875rem">{{ (page-1)*itemsPorPagina + 1 }}-{{ Math.min(page*itemsPorPagina, ventas.length) }} de {{ ventas.length }}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="page-btn" :disabled="page===1" @click="page--">‹</button>
          <button class="page-btn" :disabled="page===totalPaginas" @click="page++">›</button>
        </div>
      </div>
    </div>
  </div>
</template>
