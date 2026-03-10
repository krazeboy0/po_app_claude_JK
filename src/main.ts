import './style.css'

type VendorDetails = {
  name: string
  address: string
  pan: string
  gst: string
}

type PoItem = {
  id: number
  name: string
  quantity: number
  price: number
  imageFile?: File
  imageDataUrl?: string
}

type SavedPoItem = {
  name: string
  quantity: number
  price: number
  imageDataUrl?: string
}

type SavedPo = {
  id: number
  number: string
  dateDisplay: string
  vendor: VendorDetails
  total: number
  items: SavedPoItem[]
}

const app = document.querySelector<HTMLDivElement>('#app')

if (!app) {
  throw new Error('Root element #app not found')
}

let vendor: VendorDetails = {
  name: '',
  address: '',
  pan: '',
  gst: '',
}

let items: PoItem[] = []
let savedPos: SavedPo[] = []
let nextPoIndex = 1
let currentPoNumber = ''
let currentPoDateDisplay = ''

const createItemId = (() => {
  let current = 1
  return () => current++
})()

function formatCurrency(value: number): string {
  if (Number.isNaN(value)) return '₹0.00'
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function calculateItemTotal(item: PoItem): number {
  return item.quantity * item.price
}

function calculatePoTotal(): number {
  return items.reduce((sum, item) => sum + calculateItemTotal(item), 0)
}

function renderShell() {
  app.innerHTML = `
    <div class="page">
      <nav class="tabs">
        <button type="button" class="tab-btn" data-tab="home">Home</button>
        <button type="button" class="tab-btn tab-active" data-tab="create">Create PO</button>
        <button type="button" class="tab-btn" data-tab="view">View POs</button>
      </nav>

      <section class="tab-panel" id="tab-home">
        <header class="header header-compact">
          <div class="header-main">
            <h1 class="app-title">Jewellery Khazana Purchase Orders</h1>
            <p class="app-subtitle">Create, view and download purchase orders with product images for your vendors.</p>
          </div>
        </header>
      </section>

      <section class="tab-panel tab-panel-active" id="tab-create">
        <header class="header">
          <div class="header-main">
            <h1 class="app-title">Jewellery Khazana Purchase Order</h1>
            <p class="app-subtitle">Create a clear, visual PO with product images for your vendors.</p>
          </div>
          <div class="header-meta">
            <div class="badge">Digital PO</div>
          </div>
        </header>

        <div class="layout">
          <section class="panel panel-form">
            <div class="panel-title-row">
              <h2 class="panel-title">PO Details</h2>
              <button type="button" class="btn btn-secondary" id="generate-po-btn">Generate PO (PDF)</button>
            </div>

            <form class="po-form" id="po-form">
              <div class="section">
                <h3 class="section-title">Vendor information</h3>
                <div class="field-grid">
                  <div class="field">
                    <label for="vendor-name">Vendor name<span class="required">*</span></label>
                    <input
                      id="vendor-name"
                      name="vendor-name"
                      type="text"
                      placeholder="e.g. M/s XYZ Jewellers"
                      required
                    />
                  </div>

                  <div class="field field-full">
                    <label for="vendor-address">Vendor address<span class="required">*</span></label>
                    <textarea
                      id="vendor-address"
                      name="vendor-address"
                      rows="3"
                      placeholder="Full address including city, state and pincode"
                      required
                    ></textarea>
                  </div>

                  <div class="field">
                    <label for="vendor-pan">PAN</label>
                    <input
                      id="vendor-pan"
                      name="vendor-pan"
                      type="text"
                      placeholder="Vendor PAN number"
                    />
                  </div>

                  <div class="field">
                    <label for="vendor-gst">GST (optional)</label>
                    <input
                      id="vendor-gst"
                      name="vendor-gst"
                      type="text"
                      placeholder="Vendor GST number"
                    />
                  </div>
                </div>
              </div>

              <div class="section">
                <div class="section-header">
                  <h3 class="section-title">Jewellery items</h3>
                  <button type="button" class="btn btn-secondary" id="add-item-btn">Add item</button>
                </div>
                <p class="empty-state" id="items-empty">No items added yet. Click “Add item” to start building this PO.</p>
                <div class="items-list" id="items-list" hidden></div>
              </div>

              <div class="section">
                <h3 class="section-title">Terms &amp; conditions</h3>
                <ul class="terms-list">
                  <li>
                    20 days maximum time to complete the order; beyond this, <strong>1% will be deducted per day</strong>
                    on the total PO value.
                  </li>
                  <li>
                    Damaged products will not be accepted and will be adjusted in the invoice.
                  </li>
                </ul>
              </div>
            </form>
          </section>

          <section class="panel panel-preview">
            <div class="panel-title-row">
              <h2 class="panel-title">PO preview for vendor</h2>
              <div class="po-total">
                <span class="po-total-label">Total PO value</span>
                <span class="po-total-value" id="po-total-value">₹0.00</span>
              </div>
            </div>

            <div class="preview-card">
              <div class="preview-header">
                <div>
                  <h3 class="preview-title">Purchase Order</h3>
                  <p class="preview-subtitle">Jewellery Khazana</p>
                </div>
                <div class="preview-header-right">
                  <div class="preview-meta">
                    <div class="preview-po-number" id="preview-po-number">PO No: —</div>
                    <div class="preview-po-date" id="preview-po-date">PO Date: —</div>
                  </div>
                  <div class="preview-badge">Digital copy</div>
                </div>
              </div>

              <div class="preview-section">
                <h4>Vendor</h4>
                <p class="preview-vendor-name" id="preview-vendor-name">Vendor name will appear here</p>
                <p class="preview-vendor-address" id="preview-vendor-address">Vendor address will appear here</p>
                <div class="preview-vendor-meta">
                  <span id="preview-vendor-pan">PAN: —</span>
                  <span id="preview-vendor-gst">GST: —</span>
                </div>
              </div>

              <div class="preview-section">
                <h4>Items</h4>
                <p class="preview-empty" id="preview-items-empty">Items you add will appear here for the vendor.</p>
                <div class="preview-items-grid" id="preview-items-grid" hidden></div>
              </div>

              <div class="preview-section preview-terms">
                <h4>Terms &amp; conditions</h4>
                <ol>
                  <li>20 days max time to complete the order; 1% will be deducted daily on the total PO value after that.</li>
                  <li>Damaged product will not be accepted and will be adjusted in the invoice.</li>
                </ol>
              </div>
            </div>
          </section>
        </div>
      </section>

      <section class="tab-panel" id="tab-view">
        <header class="header header-compact">
          <div class="header-main">
            <h1 class="app-title">View Purchase Orders</h1>
            <p class="app-subtitle">All POs generated in this session appear below.</p>
          </div>
        </header>

        <section class="panel panel-preview po-list-panel">
          <h2 class="panel-title">Generated POs</h2>
          <p class="po-list-empty" id="po-list-empty">No POs generated yet. Create a PO and download the PDF to see it here.</p>
          <div class="po-list" id="po-list"></div>
        </section>
      </section>
    </div>
  `
}

function setText(selector: string, text: string) {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) return
  el.textContent = text
}

function setHtml(selector: string, html: string) {
  const el = document.querySelector<HTMLElement>(selector)
  if (!el) return
  el.innerHTML = html
}

function updateTotals() {
  const poTotal = calculatePoTotal()
  setText('#po-total-value', formatCurrency(poTotal))
}

function updateVendorPreview() {
  setText('#preview-vendor-name', vendor.name.trim() ? vendor.name.trim() : 'Vendor name will appear here')
  setHtml(
    '#preview-vendor-address',
    vendor.address.trim() ? vendor.address.trim().replace(/\n/g, '<br />') : 'Vendor address will appear here',
  )
  setText('#preview-vendor-pan', `PAN: ${vendor.pan.trim() ? vendor.pan.trim() : '—'}`)
  setText('#preview-vendor-gst', `GST: ${vendor.gst.trim() ? vendor.gst.trim() : '—'}`)
}

function updatePoMetaPreview() {
  const numberText = currentPoNumber || '—'
  const dateText = currentPoDateDisplay || '—'
  setText('#preview-po-number', `PO No: ${numberText}`)
  setText('#preview-po-date', `PO Date: ${dateText}`)
}

function ensureCurrentPoMeta() {
  if (!currentPoNumber) {
    const now = new Date()
    currentPoNumber = `JK-PO-${String(nextPoIndex).padStart(4, '0')}`
    currentPoDateDisplay = now.toLocaleDateString('en-IN')
  }
  updatePoMetaPreview()
}

function ensureItemsEmptyState() {
  const itemsEmpty = document.querySelector<HTMLElement>('#items-empty')
  const itemsList = document.querySelector<HTMLElement>('#items-list')
  const previewEmpty = document.querySelector<HTMLElement>('#preview-items-empty')
  const previewGrid = document.querySelector<HTMLElement>('#preview-items-grid')

  const hasItems = items.length > 0
  if (itemsEmpty) itemsEmpty.hidden = hasItems
  if (itemsList) itemsList.hidden = !hasItems
  if (previewEmpty) previewEmpty.hidden = hasItems
  if (previewGrid) previewGrid.hidden = !hasItems
}

function createItemRow(item: PoItem): HTMLDivElement {
  const row = document.createElement('div')
  row.className = 'item-row'
  row.dataset.itemId = String(item.id)
  row.innerHTML = `
    <div class="item-main">
      <div class="field">
        <label>Product name<span class="required">*</span></label>
        <input type="text" class="item-name" placeholder="e.g. 22K Gold Necklace Set" />
      </div>
      <div class="field field-compact">
        <label>Quantity<span class="required">*</span></label>
        <input type="number" class="item-qty" min="1" step="1" placeholder="Qty" />
      </div>
      <div class="field field-compact">
        <label>Purchase price (per unit)<span class="required">*</span></label>
        <div class="field-with-prefix">
          <span class="prefix">₹</span>
          <input type="number" class="item-price" min="0" step="0.01" placeholder="0.00" />
        </div>
      </div>
      <div class="field">
        <label>Product image<span class="required">*</span></label>
        <input type="file" class="item-image" accept="image/*" />
        <p class="field-hint">Upload a clear photo of this jewellery item.</p>
      </div>
    </div>
    <div class="item-meta">
      <div class="item-total">
        <span class="item-total-label">Line total</span>
        <span class="item-total-value" data-role="line-total">₹0.00</span>
      </div>
      <button type="button" class="btn btn-ghost btn-sm item-remove">Remove</button>
    </div>
  `

  const nameInput = row.querySelector<HTMLInputElement>('.item-name')
  const qtyInput = row.querySelector<HTMLInputElement>('.item-qty')
  const priceInput = row.querySelector<HTMLInputElement>('.item-price')
  const imageInput = row.querySelector<HTMLInputElement>('.item-image')
  const removeBtn = row.querySelector<HTMLButtonElement>('.item-remove')
  const lineTotalEl = row.querySelector<HTMLElement>('[data-role="line-total"]')

  if (nameInput) nameInput.value = item.name
  if (qtyInput) qtyInput.value = String(item.quantity)
  if (priceInput) priceInput.value = item.price ? String(item.price) : ''
  if (lineTotalEl) lineTotalEl.textContent = formatCurrency(calculateItemTotal(item))

  nameInput?.addEventListener('input', () => {
    const value = nameInput.value
    items = items.map(i => (i.id === item.id ? { ...i, name: value } : i))
    updatePreviewItem(item.id)
  })

  qtyInput?.addEventListener('input', () => {
    const value = parseInt(qtyInput.value, 10) || 0
    items = items.map(i => (i.id === item.id ? { ...i, quantity: value } : i))
    if (lineTotalEl) lineTotalEl.textContent = formatCurrency(calculateItemTotal(getItem(item.id)!))
    updatePreviewItem(item.id)
    updateTotals()
  })

  priceInput?.addEventListener('input', () => {
    const value = parseFloat(priceInput.value) || 0
    items = items.map(i => (i.id === item.id ? { ...i, price: value } : i))
    if (lineTotalEl) lineTotalEl.textContent = formatCurrency(calculateItemTotal(getItem(item.id)!))
    updatePreviewItem(item.id)
    updateTotals()
  })

  imageInput?.addEventListener('change', () => {
    const file = imageInput.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : ''
      if (!dataUrl) return
      items = items.map(i => (i.id === item.id ? { ...i, imageFile: file, imageDataUrl: dataUrl } : i))
      updatePreviewItem(item.id)
    }
    reader.readAsDataURL(file)
  })

  removeBtn?.addEventListener('click', () => {
    items = items.filter(i => i.id !== item.id)
    row.remove()
    removePreviewItem(item.id)
    ensureItemsEmptyState()
    updateTotals()
  })

  return row
}

function createPreviewItemCard(item: PoItem): HTMLElement {
  const card = document.createElement('article')
  card.className = 'preview-item'
  card.dataset.itemId = String(item.id)
  card.innerHTML = `
    <div class="preview-item-image-wrapper">
      <div class="preview-item-image placeholder" data-role="img-placeholder">Image will appear here</div>
      <img class="preview-item-image" data-role="img" alt="Jewellery item" hidden />
    </div>
    <div class="preview-item-body">
      <h5 class="preview-item-name" data-role="name">Product name</h5>
      <div class="preview-item-meta">
        <span>Qty: <strong data-role="qty">0</strong></span>
        <span>Rate: <strong data-role="rate">₹0.00</strong></span>
      </div>
      <div class="preview-item-total">
        <span>Line total</span>
        <strong data-role="total">₹0.00</strong>
      </div>
      <p class="preview-item-hint">Vendor can click the image in the digital PO to view a larger version.</p>
    </div>
  `

  const img = card.querySelector<HTMLImageElement>('[data-role="img"]')
  img?.addEventListener('click', () => {
    const url = img.dataset.imageUrl
    if (!url) return
    window.open(url, '_blank')
  })

  return card
}

function getItem(itemId: number): PoItem | undefined {
  return items.find(i => i.id === itemId)
}

function updatePreviewItem(itemId: number) {
  const item = getItem(itemId)
  const card = document.querySelector<HTMLElement>(`.preview-item[data-item-id="${itemId}"]`)
  if (!item || !card) return

  const nameEl = card.querySelector<HTMLElement>('[data-role="name"]')
  const qtyEl = card.querySelector<HTMLElement>('[data-role="qty"]')
  const rateEl = card.querySelector<HTMLElement>('[data-role="rate"]')
  const totalEl = card.querySelector<HTMLElement>('[data-role="total"]')
  const img = card.querySelector<HTMLImageElement>('[data-role="img"]')
  const placeholder = card.querySelector<HTMLElement>('[data-role="img-placeholder"]')

  if (nameEl) nameEl.textContent = item.name.trim() ? item.name.trim() : 'Product name'
  if (qtyEl) qtyEl.textContent = String(item.quantity || 0)
  if (rateEl) rateEl.textContent = formatCurrency(item.price || 0)
  if (totalEl) totalEl.textContent = formatCurrency(calculateItemTotal(item) || 0)

  if (img && placeholder) {
    if (item.imageDataUrl) {
      img.hidden = false
      placeholder.hidden = true
      img.src = item.imageDataUrl
      img.dataset.imageUrl = item.imageDataUrl
      img.alt = item.name.trim() ? item.name.trim() : 'Jewellery item'
    } else {
      img.hidden = true
      placeholder.hidden = false
      img.removeAttribute('src')
      delete img.dataset.imageUrl
    }
  }
}

function removePreviewItem(itemId: number) {
  document.querySelector<HTMLElement>(`.preview-item[data-item-id="${itemId}"]`)?.remove()
}

function validateForPdf(): string[] {
  const errors: string[] = []
  if (!vendor.name.trim()) errors.push('Vendor name is required.')
  if (!vendor.address.trim()) errors.push('Vendor address is required.')
  if (items.length === 0) errors.push('Please add at least 1 jewellery item.')

  items.forEach((item, idx) => {
    const prefix = `Item ${idx + 1}`
    if (!item.name.trim()) errors.push(`${prefix}: Product name is required.`)
    if (!item.quantity || item.quantity < 1) errors.push(`${prefix}: Quantity must be at least 1.`)
    if (item.price === undefined || item.price === null || item.price < 0) errors.push(`${prefix}: Price must be 0 or more.`)
    if (!item.imageDataUrl) errors.push(`${prefix}: Product image is required.`)
  })

  return errors
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function buildPdfNode(): HTMLDivElement {
  // kept only for potential future use; current PDF generation
  // uses the on-screen preview card directly
  const dummy = document.createElement('div')
  return dummy
}

function refreshSavedPoList() {
  const emptyEl = document.querySelector<HTMLElement>('#po-list-empty')
  const listEl = document.querySelector<HTMLElement>('#po-list')
  if (!emptyEl || !listEl) return

  listEl.innerHTML = ''

  if (savedPos.length === 0) {
    emptyEl.hidden = false
    return
  }

  emptyEl.hidden = true

  savedPos.forEach(po => {
    const row = document.createElement('div')
    row.className = 'po-list-row'
    row.innerHTML = `
      <button type="button" class="po-list-main" data-role="open">
        <div class="po-list-number">${escapeHtml(po.number)}</div>
        <div class="po-list-vendor">${escapeHtml(po.vendor.name || 'Unknown vendor')}</div>
      </button>
      <div class="po-list-meta">
        <span class="po-list-date">${escapeHtml(po.dateDisplay)}</span>
        <span class="po-list-total">${escapeHtml(formatCurrency(po.total))}</span>
        <button type="button" class="po-list-download" data-role="download">Download PDF</button>
      </div>
    `

    const openBtn = row.querySelector<HTMLButtonElement>('[data-role="open"]')
    const downloadBtn = row.querySelector<HTMLButtonElement>('[data-role="download"]')

    openBtn?.addEventListener('click', () => {
      openSavedPoModal(po)
    })

    downloadBtn?.addEventListener('click', event => {
      event.stopPropagation()
      void generatePdfFromSaved(po)
    })

    listEl.appendChild(row)
  })
}

async function persistNewPo(po: SavedPo): Promise<void> {
  try {
    const response = await fetch('/api/pos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(po),
    })
    if (!response.ok) {
      console.error('Failed to save PO:', response.statusText)
    }
  } catch (err) {
    console.error('Network error saving PO:', err)
  }
}

async function restoreSavedPos(): Promise<void> {
  try {
    const response = await fetch('/api/pos')
    if (!response.ok) return
    const parsed = await response.json() as SavedPo[]
    if (!Array.isArray(parsed)) return
    savedPos = parsed

    // derive next PO index from highest existing number
    const maxIndex = parsed.reduce((max, po) => {
      const match = po.number.match(/-(\d+)$/)
      if (!match) return max
      const n = Number.parseInt(match[1], 10)
      if (Number.isNaN(n)) return max
      return Math.max(max, n)
    }, 0)
    nextPoIndex = maxIndex > 0 ? maxIndex + 1 : 1
  } catch (err) {
    console.error('Failed to restore POs:', err)
  }
}

function buildSavedPoCardHtml(po: SavedPo): string {
  const itemsHtml =
    po.items.length === 0
      ? '<p class="preview-empty">No items recorded for this PO.</p>'
      : `<div class="preview-items-grid">
          ${po.items
            .map(
              item => `
            <article class="preview-item">
              ${
                item.imageDataUrl
                  ? `<div class="preview-item-image-wrapper">
                      <img class="preview-item-image" src="${item.imageDataUrl}" alt="${escapeHtml(
                      item.name || 'Jewellery item',
                    )}" />
                    </div>`
                  : ''
              }
              <div class="preview-item-body">
                <h5 class="preview-item-name">${escapeHtml(item.name || 'Product')}</h5>
                <div class="preview-item-meta">
                  <span>Qty: <strong>${escapeHtml(String(item.quantity))}</strong></span>
                  <span>Rate: <strong>${escapeHtml(formatCurrency(item.price))}</strong></span>
                </div>
                <div class="preview-item-total">
                  <span>Line total</span>
                  <strong>${escapeHtml(formatCurrency(item.quantity * item.price))}</strong>
                </div>
              </div>
            </article>
          `,
            )
            .join('')}
        </div>`

  return `
    <div class="preview-card">
      <div class="preview-header">
        <div>
          <h3 class="preview-title">Purchase Order</h3>
          <p class="preview-subtitle">Jewellery Khazana</p>
        </div>
        <div class="preview-header-right">
          <div class="preview-meta">
            <div class="preview-po-number">PO No: ${escapeHtml(po.number)}</div>
            <div class="preview-po-date">PO Date: ${escapeHtml(po.dateDisplay)}</div>
          </div>
          <div class="preview-badge">Digital copy</div>
        </div>
      </div>

      <div class="preview-section">
        <h4>Vendor</h4>
        <p class="preview-vendor-name">${escapeHtml(po.vendor.name || '')}</p>
        <p class="preview-vendor-address">
          ${escapeHtml(po.vendor.address || '').replace(/\n/g, '<br />')}
        </p>
        <div class="preview-vendor-meta">
          <span>PAN: ${escapeHtml(po.vendor.pan || '—')}</span>
          <span>GST: ${escapeHtml(po.vendor.gst || '—')}</span>
        </div>
      </div>

      <div class="preview-section">
        <h4>Items</h4>
        ${itemsHtml}
      </div>

      <div class="preview-section preview-terms">
        <h4>Terms &amp; conditions</h4>
        <ol>
          <li>20 days max time to complete the order; 1% will be deducted daily on the total PO value after that.</li>
          <li>Damaged product will not be accepted and will be adjusted in the invoice.</li>
        </ol>
      </div>
    </div>
  `
}

function ensureSavedPoModal() {
  let modal = document.querySelector<HTMLDivElement>('#saved-po-modal')
  if (modal) return modal

  modal = document.createElement('div')
  modal.id = 'saved-po-modal'
  modal.className = 'po-modal'
  modal.innerHTML = `
    <div class="po-modal-backdrop" data-role="backdrop"></div>
    <div class="po-modal-content">
      <button type="button" class="po-modal-close" data-role="close" aria-label="Close">×</button>
      <div class="po-modal-body" data-role="body"></div>
    </div>
  `
  document.body.appendChild(modal)

  const close = () => {
    modal!.classList.remove('po-modal-visible')
  }

  modal.querySelector<HTMLElement>('[data-role="backdrop"]')?.addEventListener('click', close)
  modal.querySelector<HTMLButtonElement>('[data-role="close"]')?.addEventListener('click', close)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') close()
  })

  return modal
}

function openSavedPoModal(po: SavedPo) {
  const modal = ensureSavedPoModal()
  const body = modal.querySelector<HTMLElement>('[data-role="body"]')
  if (!body) return
  body.innerHTML = buildSavedPoCardHtml(po)
  modal.classList.add('po-modal-visible')
}

async function generatePdfFromSaved(po: SavedPo) {
  const { default: html2pdf } = await import('html2pdf.js')

  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-99999px'
  container.style.top = '0'
  container.innerHTML = buildSavedPoCardHtml(po)
  document.body.appendChild(container)

  const node = container.querySelector<HTMLElement>('.preview-card')
  if (!node) return

  const filename = `${po.number.replace(/\s+/g, '_')}.pdf`

  await html2pdf()
    .set({
      margin: 10,
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
    })
    .from(node)
    .save()

  container.remove()
}

async function generatePdf() {
  const errors = validateForPdf()
  if (errors.length > 0) {
    alert(errors.join('\n'))
    return
  }

  ensureCurrentPoMeta()

  const { default: html2pdf } = await import('html2pdf.js')

  const node = document.querySelector<HTMLElement>('.preview-card')
  if (!node) {
    alert('Preview is not ready yet.')
    return
  }

  const now = new Date()
  const filename = `JewelleryKhazana-PO-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate(),
  ).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.pdf`

  await html2pdf()
    .set({
      margin: 10,
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
    })
    .from(node)
    .save()

  const poTotal = calculatePoTotal()
  const saved: SavedPo = {
    id: Date.now(),
    number: currentPoNumber,
    dateDisplay: currentPoDateDisplay,
    vendor: { ...vendor },
    total: poTotal,
    items: items.map(i => ({
      name: i.name,
      quantity: i.quantity,
      price: i.price,
      imageDataUrl: i.imageDataUrl,
    })),
  }
  savedPos = [saved, ...savedPos]
  refreshSavedPoList()
  await persistNewPo(saved)

  nextPoIndex += 1
  currentPoNumber = ''
  currentPoDateDisplay = ''
  ensureCurrentPoMeta()
}

async function mount(): Promise<void> {
  renderShell()

  const listEmpty = document.querySelector<HTMLElement>('#po-list-empty')
  if (listEmpty) listEmpty.textContent = 'Loading saved POs…'

  await restoreSavedPos()

  const vendorNameInput = document.querySelector<HTMLInputElement>('#vendor-name')
  const vendorAddressInput = document.querySelector<HTMLTextAreaElement>('#vendor-address')
  const vendorPanInput = document.querySelector<HTMLInputElement>('#vendor-pan')
  const vendorGstInput = document.querySelector<HTMLInputElement>('#vendor-gst')
  const addItemBtn = document.querySelector<HTMLButtonElement>('#add-item-btn')
  const generateBtn = document.querySelector<HTMLButtonElement>('#generate-po-btn')
  const tabButtons = document.querySelectorAll<HTMLButtonElement>('.tab-btn')
  const tabHome = document.querySelector<HTMLElement>('#tab-home')
  const tabCreate = document.querySelector<HTMLElement>('#tab-create')
  const tabView = document.querySelector<HTMLElement>('#tab-view')

  // initialize form values once
  if (vendorNameInput) vendorNameInput.value = vendor.name
  if (vendorAddressInput) vendorAddressInput.value = vendor.address
  if (vendorPanInput) vendorPanInput.value = vendor.pan
  if (vendorGstInput) vendorGstInput.value = vendor.gst

  function activateTab(tab: 'home' | 'create' | 'view') {
    const map: Record<'home' | 'create' | 'view', HTMLElement | null> = {
      home: tabHome,
      create: tabCreate,
      view: tabView,
    }

    ;(['home', 'create', 'view'] as const).forEach(key => {
      const panel = map[key]
      if (!panel) return
      if (key === tab) {
        panel.classList.add('tab-panel-active')
      } else {
        panel.classList.remove('tab-panel-active')
      }
    })

    tabButtons.forEach(btn => {
      const target = btn.dataset.tab as 'home' | 'create' | 'view' | undefined
      if (!target) return
      if (target === tab) {
        btn.classList.add('tab-active')
      } else {
        btn.classList.remove('tab-active')
      }
    })
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab as 'home' | 'create' | 'view' | undefined
      if (!tab) return
      activateTab(tab)
    })
  })

  vendorNameInput?.addEventListener('input', () => {
    vendor = { ...vendor, name: vendorNameInput.value }
    updateVendorPreview()
  })

  vendorAddressInput?.addEventListener('input', () => {
    vendor = { ...vendor, address: vendorAddressInput.value }
    updateVendorPreview()
  })

  vendorPanInput?.addEventListener('input', () => {
    vendor = { ...vendor, pan: vendorPanInput.value }
    updateVendorPreview()
  })

  vendorGstInput?.addEventListener('input', () => {
    vendor = { ...vendor, gst: vendorGstInput.value }
    updateVendorPreview()
  })

  addItemBtn?.addEventListener('click', () => {
    const newItem: PoItem = {
      id: createItemId(),
      name: '',
      quantity: 1,
      price: 0,
    }
    items = [...items, newItem]

    const itemsList = document.querySelector<HTMLDivElement>('#items-list')
    const previewGrid = document.querySelector<HTMLDivElement>('#preview-items-grid')
    if (!itemsList || !previewGrid) return

    const row = createItemRow(newItem)
    itemsList.appendChild(row)

    const card = createPreviewItemCard(newItem)
    previewGrid.appendChild(card)
    updatePreviewItem(newItem.id)

    ensureItemsEmptyState()
    updateTotals()
  })

  generateBtn?.addEventListener('click', () => {
    void generatePdf()
  })

  // initial preview
  ensureCurrentPoMeta()
  updateVendorPreview()
  ensureItemsEmptyState()
  updateTotals()
  refreshSavedPoList()

  activateTab('create')
}

void mount()
