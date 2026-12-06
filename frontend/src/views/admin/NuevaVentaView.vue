<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import { formatPrice } from '../../lib/format'

const clientes = ref([])
const productos = ref([])
const clienteId = ref('')
const metodoPago = ref('efectivo')
const carrito = ref([])
const busqueda = ref('')
const error = ref('')
const ok = ref('')
const loading = ref(true)
const guardando = ref(false)

onMounted(async () => {
  try {
    const [c, p] = await Promise.all([apiFetch('/clientes').catch(()=>[]), apiFetch('/productos').catch(()=>[])])
    clientes.value = Array.isArray(c)?c:[]
    productos.value = (Array.isArray(p)?p:[]).filter(x => x.activo)
  } finally { loading.value = false }
})

const productosFiltrados = computed(() => {
  const q = busqueda.value.toLowerCase().trim()
  const base = productos.value
  if (!q) return base.slice(0, 20)
  return base.filter(p => (p.nombre||'').toLowerCase().includes(q) || (p.codigo||'').toLowerCase().includes(q)).slice(0,20)
})

function addProducto(p) {
  const existe = carrito.value.find(i => i.producto_id === p.producto_id)
  const stock = Number(p.stock_actual) || 0
  if (existe) { if (existe.cantidad < stock) existe.cantidad++ }
  else carrito.value.push({ producto_id: p.producto_id, nombre: p.nombre, precio: Number(p.precio_venta)||0, cantidad: 1, stock })
}
function quitar(id){ carrito.value = carrito.value.filter(i=>i.producto_id!==id) }
function total(){ return carrito.value.reduce((s,i)=>s + i.precio*i.cantidad, 0) }

async function guardarVenta() {
  error.value=''; ok.value=''
  if (carrito.value.length === 0) { error.value='Agrega al menos un producto'; return }
  guardando.value = true
  try {
    const payload = {
      cliente_id: clienteId.value ? parseInt(clienteId.value) : null,
      metodo_pago: metodoPago.value,
      detalles: carrito.value.map(i => ({ producto_id: i.producto_id, cantidad: i.cantidad, precio_unitario: i.precio, descuento: 0 }))
    }
    await apiFetch('/ventas', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
    ok.value = 'Venta registrada correctamente'
    carrito.value = []; clienteId.value=''; busqueda.value=''
    const p = await apiFetch('/productos').catch(()=>[]); productos.value = (Array.isArray(p)?p:[]).filter(x=>x.activo)
  } catch(e) { error.value = e.message || 'Error al registrar venta' }
  finally { guardando.value = false }
}
</script>
<template>
  <div>
    <h1 class="page-title">Nueva Venta</h1>
    <p class="page-sub">Registra una venta seleccionando cliente y productos</p>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="grid-2">
      <div class="panel">
        <h3>Productos</h3>
        <input class="search" v-model="busqueda" placeholder="Buscar producto..." style="margin-bottom:1rem;max-width:none;" />
        <div style="max-height:420px; overflow:auto; display:flex; flex-direction:column; gap:.5rem;">
          <div v-for="p in productosFiltrados" :key="p.producto_id" style="display:flex;justify-content:space-between;align-items:center;padding:.75rem;border:1px solid #e5e7eb;border-radius:.75rem;gap:.75rem;">
            <div>
              <div style="font-weight:600;color:#1f2937;">{{ p.nombre }}</div>
              <div class="muted" style="font-size:.8rem;">Bs {{ formatPrice(p.precio_venta) }} · Stock: {{ p.stock_actual }}</div>
            </div>
            <button class="btn btn-primary" style="padding:.4rem .75rem;" @click="addProducto(p)" :disabled="Number(p.stock_actual) <= 0">Agregar</button>
          </div>
          <div v-if="productosFiltrados.length===0" class="empty">No hay productos</div>
        </div>
      </div>
      <div class="panel">
        <h3>Detalle de venta</h3>
        <div class="form-group">
          <label>Cliente (opcional)</label>
          <select class="form-control" v-model="clienteId">
            <option value="">Consumidor final</option>
            <option v-for="c in clientes" :key="c.cliente_id" :value="String(c.cliente_id)">{{ c.nombre }} - {{ c.nit_ci }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>Método de pago</label>
          <select class="form-control" v-model="metodoPago">
            <option value="efectivo">Efectivo</option>
            <option value="qr">QR</option>
            <option value="transferencia">Transferencia</option>
          </select>
        </div>
        <div class="table-wrap" style="margin-bottom:1rem;">
          <table>
            <thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Subt.</th><th></th></tr></thead>
            <tbody>
              <tr v-for="i in carrito" :key="i.producto_id">
                <td>{{ i.nombre }}</td>
                <td><input type="number" min="1" :max="i.stock" v-model.number="i.cantidad" class="form-control" style="padding:.35rem .5rem;width:80px;" /></td>
                <td>Bs {{ formatPrice(i.precio) }}</td>
                <td>Bs {{ formatPrice(i.precio * i.cantidad) }}</td>
                <td><button class="action-btn action-delete" @click="quitar(i.producto_id)">X</button></td>
              </tr>
              <tr v-if="carrito.length===0"><td colspan="5" class="empty">Carrito vacío</td></tr>
            </tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <span style="font-weight:700;color:#1f2937;font-size:1.1rem;">Total</span>
          <span style="font-weight:700;color:#1f2937;font-size:1.25rem;">Bs {{ formatPrice(total()) }}</span>
        </div>
        <div v-if="error" class="alert-error">{{ error }}</div>
        <div v-if="ok" style="padding:.75rem;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:.75rem;color:#065f46;margin-bottom:1rem;">{{ ok }}</div>
        <button class="btn btn-primary" style="width:100%;justify-content:center;padding:.9rem;font-weight:700;" :disabled="guardando" @click="guardarVenta">
          {{ guardando ? 'Guardando...' : 'Registrar Venta' }}
        </button>
      </div>
    </div>
  </div>
</template>
