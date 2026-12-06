<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import { formatPrice } from '../../lib/format'
import ConfirmModal from '../../components/ConfirmModal.vue'

const productos = ref([])
const proveedores = ref([])
const categorias = ref([])
const loading = ref(true)
const showModal = ref(false)
const editando = ref(null)
const busqueda = ref('')
const page = ref(1)
const showConfirm = ref(false)
const itemToDelete = ref(null)
const errorGeneral = ref('')
const duplicados = ref([])
const errores = ref({})

const form = ref(emptyForm())
function emptyForm() {
  return { nombre:'', descripcion:'', tipo_producto:'bebida', stock_actual:0, costo_unitario:0, precio_venta:0, precio_botella:0, activo:true, categoria:'', marca:'', presentacion_ml:'', tipo_envase:'', unidades_por_caja:'', proveedor_id:'' }
}

onMounted(async () => { await Promise.all([fetchProductos(), fetchProveedores(), fetchCategorias()]) })

async function fetchProductos() {
  loading.value = true
  try { productos.value = await apiFetch('/productos') || [] } catch { productos.value = [] } finally { loading.value = false }
}
async function fetchProveedores() {
  try { const d = await apiFetch('/proveedores'); proveedores.value = (Array.isArray(d)?d:[]).filter(p=>p.activo!==false) } catch { proveedores.value = [] }
}
async function fetchCategorias() {
  try { const d = await apiFetch('/productos/categorias'); categorias.value = Array.isArray(d)?d:[] } catch { categorias.value = [] }
}

function formatStock(p) {
  const uds = Number(p.unidades_por_caja) || 1
  const total = Number(p.stock_actual) || 0
  const cajas = Math.floor(total / uds)
  const sueltas = total % uds
  return sueltas > 0 ? `${cajas} caja${cajas!==1?'s':''} | ${sueltas} und` : `${cajas} caja${cajas!==1?'s':''}`
}

function resetForm() { form.value = emptyForm(); errores.value={}; errorGeneral.value=''; duplicados.value=[]; editando.value=null; showModal.value=true }
function closeModal() { showModal.value=false; editando.value=null; errores.value={}; errorGeneral.value=''; duplicados.value=[] }

function handleEdit(p) {
  editando.value = p.producto_id
  const uds = Number(p.unidades_por_caja) || 1
  form.value = {
    nombre:p.nombre||'', descripcion:p.descripcion||'', tipo_producto:p.tipo_producto||'bebida',
    stock_actual: Math.floor(Number(p.stock_actual)/uds),
    costo_unitario:Number(p.costo_unitario)||0, precio_venta:Number(p.precio_venta)||0, precio_botella:Number(p.precio_botella)||0,
    activo: !!p.activo, categoria:p.categoria||'', marca:p.marca||'',
    presentacion_ml: p.presentacion_ml ? String(Math.round(Number(p.presentacion_ml))) : '',
    tipo_envase:p.tipo_envase||'', unidades_por_caja: p.unidades_por_caja ? String(Math.round(Number(p.unidades_por_caja))) : '',
    proveedor_id: p.proveedor_id ? String(p.proveedor_id) : ''
  }
  errores.value={}; errorGeneral.value=''; duplicados.value=[]; showModal.value=true
}

function validate() {
  const e = {}
  if (!form.value.nombre.trim()) e.nombre = 'El nombre es obligatorio'
  if (!form.value.categoria) e.categoria = 'La categoría es obligatoria'
  if (form.value.stock_actual === '' || form.value.stock_actual === null) e.stock_actual = 'Stock obligatorio'
  if (form.value.costo_unitario === '' || form.value.costo_unitario === 0) e.costo_unitario = 'Costo obligatorio'
  if (form.value.precio_venta === '' || form.value.precio_venta === 0) e.precio_venta = 'Precio obligatorio'
  if (form.value.tipo_producto === 'bebida' && !form.value.tipo_envase) e.tipo_envase = 'Seleccione tipo de envase'
  if (!form.value.unidades_por_caja) e.unidades_por_caja = 'Unidades por caja obligatorias'
  errores.value = e
  return Object.keys(e).length === 0
}

async function handleSubmit() {
  if (!validate()) return
  errorGeneral.value=''; duplicados.value=[]
  const uds = Number(form.value.unidades_por_caja) || 1
  const payload = {
    ...form.value,
    stock_actual: Math.round(Number(form.value.stock_actual) * uds),
    presentacion_ml: form.value.presentacion_ml === '' ? null : form.value.presentacion_ml,
    unidades_por_caja: form.value.unidades_por_caja === '' ? null : form.value.unidades_por_caja,
    proveedor_id: form.value.proveedor_id === '' ? null : parseInt(form.value.proveedor_id)
  }
  try {
    if (editando.value) await apiFetch(`/productos/${editando.value}`, { method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
    else await apiFetch('/productos', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
    closeModal(); await fetchProductos(); await fetchCategorias()
  } catch (e) {
    errorGeneral.value = e.message || 'Error al guardar'
    if (e.data?.campos) duplicados.value = e.data.campos
  }
}

function askDelete(id) { itemToDelete.value = id; showConfirm.value = true }
async function confirmDelete() {
  if (!itemToDelete.value) return
  try { await apiFetch(`/productos/${itemToDelete.value}`, { method:'DELETE' }); await fetchProductos() }
  catch (e) { alert('Error al eliminar: ' + (e.message || 'Error desconocido')) }
  finally { showConfirm.value=false; itemToDelete.value=null }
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
    <div class="toolbar">
      <h1 class="page-title" style="margin:0">Productos</h1>
      <button class="btn btn-primary" @click="resetForm">
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
        Nuevo Producto
      </button>
    </div>

    <div style="margin-bottom:1rem;">
      <input class="search" v-model="busqueda" @input="page=1" placeholder="Buscar por código, nombre o categoría..." />
    </div>

    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th></th><th>Código</th><th>Nombre</th><th>Tipo</th><th>Categoría</th><th>Proveedor</th><th>Stock (Caja)</th><th>Costo</th><th>Estado</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(p, idx) in dataPaginada" :key="p.producto_id">
            <td>{{ (page-1)*itemsPorPagina + idx + 1 }}</td>
            <td>{{ p.codigo || `PR-${String(p.producto_id).padStart(4,'0')}` }}</td>
            <td>{{ p.nombre }}</td>
            <td><span class="badge badge-blue">{{ p.tipo_envase || '-' }}</span></td>
            <td>{{ p.categoria || '-' }}</td>
            <td>{{ p.proveedor_nombre || '-' }}</td>
            <td><span :class="Math.floor(Number(p.stock_actual)/(Number(p.unidades_por_caja)||1)) <= 8 ? 'low-stock' : ''">{{ formatStock(p) }}</span></td>
            <td>Bs {{ formatPrice(p.costo_unitario) }}</td>
            <td><span class="badge" :class="p.activo ? 'badge-green' : 'badge-gray'">{{ p.activo ? 'Activo' : 'Inactivo' }}</span></td>
            <td>
              <div class="actions">
                <button class="action-btn action-edit" @click="handleEdit(p)" title="Editar">
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                </button>
                <button class="action-btn action-delete" @click="askDelete(p.producto_id)" title="Eliminar">
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="dataPaginada.length===0"><td colspan="10" class="empty">No se encontraron productos</td></tr>
        </tbody>
      </table>
      <div v-if="totalPaginas > 1" class="pagination">
        <span class="muted" style="font-size:.875rem">{{ (page-1)*itemsPorPagina + 1 }}-{{ Math.min(page*itemsPorPagina, filtrados.length) }} de {{ filtrados.length }}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="page-btn" :disabled="page===1" @click="page--">‹</button>
          <button v-for="pNum in totalPaginas" :key="pNum" class="page-btn" :class="{active:pNum===page}" @click="page=pNum" v-show="totalPaginas<=7 || Math.abs(pNum-page)<=2 || pNum===1 || pNum===totalPaginas">{{ pNum }}</button>
          <button class="page-btn" :disabled="page===totalPaginas" @click="page++">›</button>
        </div>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <div style="padding:.75rem;background:rgba(255,255,255,.2);border-radius:.75rem;display:flex;">
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>
          </div>
          <h2>{{ editando ? 'Editar Producto' : 'Nuevo Producto' }}</h2>
        </div>
        <form class="modal-body" @submit.prevent="handleSubmit">
          <div class="form-grid">
            <div class="form-group">
              <label>Nombre</label>
              <input class="form-control" :class="{error: errores.nombre || duplicados.includes('nombre')}" v-model="form.nombre" />
              <p v-if="errores.nombre" class="error-text">{{ errores.nombre }}</p>
            </div>
            <div class="form-group">
              <label>Tipo de Producto</label>
              <select class="form-control" v-model="form.tipo_producto">
                <option value="bebida">Bebida</option>
                <option value="snack">Snack</option>
                <option value="otro">Otro</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Descripción</label>
            <textarea class="form-control" v-model="form.descripcion" rows="2"></textarea>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label>Stock (Cajas)</label>
              <input type="number" class="form-control" :class="{error: errores.stock_actual}" v-model.number="form.stock_actual" min="0" />
              <p v-if="errores.stock_actual" class="error-text">{{ errores.stock_actual }}</p>
            </div>
            <div class="form-group">
              <label>Unidades por caja</label>
              <input type="number" class="form-control" :class="{error: errores.unidades_por_caja}" v-model="form.unidades_por_caja" min="1" />
              <p v-if="errores.unidades_por_caja" class="error-text">{{ errores.unidades_por_caja }}</p>
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label>Marca</label>
              <input class="form-control" v-model="form.marca" />
            </div>
            <div class="form-group">
              <label>Categoría</label>
              <input class="form-control" :class="{error: errores.categoria}" v-model="form.categoria" list="categorias-list" />
              <datalist id="categorias-list">
                <option v-for="c in categorias" :key="c" :value="c" />
              </datalist>
              <p v-if="errores.categoria" class="error-text">{{ errores.categoria }}</p>
            </div>
          </div>
          <div class="form-grid" v-if="form.tipo_producto === 'bebida'">
            <div class="form-group">
              <label>Presentación (ml)</label>
              <input class="form-control" v-model="form.presentacion_ml" />
            </div>
            <div class="form-group">
              <label>Tipo envase</label>
              <select class="form-control" :class="{error: errores.tipo_envase}" v-model="form.tipo_envase">
                <option value="">Seleccionar</option>
                <option value="Botella">Botella</option>
                <option value="Lata">Lata</option>
              </select>
              <p v-if="errores.tipo_envase" class="error-text">{{ errores.tipo_envase }}</p>
            </div>
          </div>
          <div class="form-group" v-else>
            <label>Presentación (g/kg)</label>
            <input class="form-control" v-model="form.presentacion_ml" />
          </div>
          <div class="form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));">
            <div class="form-group">
              <label>Costo compra caja (Bs)</label>
              <input type="number" step="0.01" class="form-control" :class="{error: errores.costo_unitario}" v-model.number="form.costo_unitario" min="0" />
              <p v-if="errores.costo_unitario" class="error-text">{{ errores.costo_unitario }}</p>
            </div>
            <div class="form-group">
              <label>Precio caja (Bs)</label>
              <input type="number" step="0.01" class="form-control" :class="{error: errores.precio_venta}" v-model.number="form.precio_venta" min="0" />
              <p v-if="errores.precio_venta" class="error-text">{{ errores.precio_venta }}</p>
            </div>
            <div class="form-group">
              <label>Precio unidad (Bs)</label>
              <input type="number" step="0.01" class="form-control" v-model.number="form.precio_botella" min="0" />
            </div>
          </div>
          <div class="form-group">
            <label>Proveedor</label>
            <select class="form-control" v-model="form.proveedor_id">
              <option value="">Sin proveedor</option>
              <option v-for="pr in proveedores" :key="pr.proveedor_id" :value="String(pr.proveedor_id)">{{ pr.nombre }}</option>
            </select>
          </div>
          <label class="check-row">
            <input type="checkbox" v-model="form.activo" style="width:18px;height:18px;" />
            <span style="font-weight:600;">Producto activo</span>
          </label>
          <div v-if="errorGeneral" class="alert-error" style="margin-top:1rem;">{{ errorGeneral }}</div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Guardar</button>
            <button type="button" class="btn btn-secondary" @click="closeModal">Cancelar</button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmModal :is-open="showConfirm" title="Eliminar Producto" message="¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer." @confirm="confirmDelete" @cancel="showConfirm=false" />
  </div>
</template>
