<script setup>
import { ref, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import { formatPrice, formatDate } from '../../lib/format'

const ventas = ref([])
const productos = ref([])
const loading = ref(true)
const desde = ref('')
const hasta = ref('')

onMounted(async () => {
  loading.value = true
  try {
    const [v, p] = await Promise.all([apiFetch('/ventas').catch(()=>[]), apiFetch('/productos').catch(()=>[])])
    ventas.value = Array.isArray(v)?v:[]
    productos.value = Array.isArray(p)?p:[]
  } finally { loading.value=false }
})

function filtradas() {
  return ventas.value.filter(v => {
    if (v.estado !== 'completada') return false
    const f = new Date(v.fecha_venta || v.fecha)
    if (desde.value && f < new Date(desde.value)) return false
    if (hasta.value) { const h = new Date(hasta.value); h.setHours(23,59,59,999); if (f>h) return false }
    return true
  })
}
function totalVentas(){ return filtradas().reduce((s,v)=>s+Number(v.total||0),0) }
function totalGanancia(){
  // aproximación: usa margen si viene; si no, 0
  return filtradas().reduce((s,v)=>s+Number(v.ganancia||0),0)
}
function exportCSV(){
  const rows = [['ID','Fecha','Cliente','Vendedor','Total','Estado']]
  filtradas().forEach(v => rows.push([v.venta_id, formatDate(v.fecha_venta||v.fecha), v.cliente_nombre||'Consumidor final', v.usuario_nombre||'', v.total, v.estado]))
  const csv = rows.map(r => r.map(x=>`"${String(x??'').replace(/"/g,'""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'})
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'reporte_ventas.csv'; a.click()
}
</script>
<template>
  <div>
    <div class="toolbar">
      <h1 class="page-title" style="margin:0">Reportes</h1>
      <button class="btn btn-primary" @click="exportCSV">Exportar CSV</button>
    </div>
    <div class="panel" style="margin-bottom:1.5rem;">
      <div class="form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr)); align-items:end;">
        <div class="form-group" style="margin:0"><label>Desde</label><input type="date" class="form-control" v-model="desde" /></div>
        <div class="form-group" style="margin:0"><label>Hasta</label><input type="date" class="form-control" v-model="hasta" /></div>
        <div class="form-group" style="margin:0"><label>&nbsp;</label><button class="btn btn-secondary" style="width:100%;justify-content:center;" @click="desde='';hasta=''">Limpiar</button></div>
      </div>
    </div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <template v-else>
      <div class="cards" style="grid-template-columns:repeat(3,minmax(0,1fr));">
        <div class="card"><p class="muted" style="margin:0 0 .5rem;font-size:.875rem;">Ventas completadas</p><div class="stat-big">{{ filtradas().length }}</div></div>
        <div class="card"><p class="muted" style="margin:0 0 .5rem;font-size:.875rem;">Total vendido</p><div class="stat-big">Bs {{ formatPrice(totalVentas()) }}</div></div>
        <div class="card"><p class="muted" style="margin:0 0 .5rem;font-size:.875rem;">Productos activos</p><div class="stat-big">{{ productos.filter(p=>p.activo).length }}</div></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Vendedor</th><th>Total</th></tr></thead>
          <tbody>
            <tr v-for="v in filtradas()" :key="v.venta_id">
              <td>{{ v.venta_id }}</td>
              <td>{{ formatDate(v.fecha_venta||v.fecha) }}</td>
              <td>{{ v.cliente_nombre || 'Consumidor final' }}</td>
              <td>{{ v.usuario_nombre || '-' }}</td>
              <td>Bs {{ formatPrice(v.total) }}</td>
            </tr>
            <tr v-if="filtradas().length===0"><td colspan="5" class="empty">No hay ventas en el rango</td></tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>
