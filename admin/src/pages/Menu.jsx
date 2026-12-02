import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, money } from '../api.js'

const IMAGE_CHOICES = [
  { src: '/images/fried-rice.jpg', label: 'Fried rice' },
  { src: '/images/breads.jpg', label: 'Breads' },
  { src: '/images/gravy.jpg', label: 'Gravy' },
  { src: '/images/tandoori.jpg', label: 'Tandoori' },
  { src: '/images/hero.jpg', label: 'Spread' },
]

const blankDish = {
  name: '',
  categoryId: '',
  price: '',
  description: '',
  veg: true,
  image: '/images/hero.jpg',
  available: true,
  discount: 0,
  tags: [],
}

export default function Menu() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blankDish)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [catForm, setCatForm] = useState({ name: '', tagline: '', image: '/images/hero.jpg' })
  const [catError, setCatError] = useState('')

  const load = useCallback(async () => {
    try {
      const { products: list, categories: cats } = await api.products()
      setProducts(list)
      setCategories(cats)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return products.filter((product) => {
      const matchCategory = categoryFilter === 'all' || product.categoryId === categoryFilter
      return matchCategory && (!needle || product.name.toLowerCase().includes(needle))
    })
  }, [products, search, categoryFilter])

  const categoryName = (id) => categories.find((category) => category.id === id)?.name || '—'

  function openNew() {
    setEditing('new')
    setForm({ ...blankDish, categoryId: categories[0]?.id || '' })
    setFormError('')
  }

  function openEdit(product) {
    setEditing(product.id)
    setForm({
      name: product.name,
      categoryId: product.categoryId,
      price: String(product.price),
      description: product.description || '',
      veg: Boolean(product.veg),
      image: product.image || '/images/hero.jpg',
      available: product.available !== false,
      discount: product.discount || 0,
      tags: product.tags || [],
    })
    setFormError('')
  }

  async function saveDish(event) {
    event.preventDefault()
    setBusy(true)
    setFormError('')
    try {
      const payload = { ...form, price: Number(form.price), discount: Number(form.discount) || 0 }
      if (editing === 'new') await api.createProduct(payload)
      else await api.updateProduct(editing, payload)
      await load()
      setEditing(null)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleAvailable(product) {
    setBusyId(product.id)
    try {
      await api.updateProduct(product.id, { available: !product.available })
      setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, available: !item.available } : item)))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  async function removeDish(product) {
    if (!window.confirm(`Delete “${product.name}” from the menu?`)) return
    setBusyId(product.id)
    try {
      await api.deleteProduct(product.id)
      setProducts((current) => current.filter((item) => item.id !== product.id))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  async function addCategory(event) {
    event.preventDefault()
    setCatError('')
    try {
      await api.createCategory(catForm)
      setCatForm({ name: '', tagline: '', image: '/images/hero.jpg' })
      await load()
    } catch (err) {
      setCatError(err.message)
    }
  }

  async function removeCategory(category) {
    if (!window.confirm(`Delete the “${category.name}” category?`)) return
    setCatError('')
    try {
      await api.deleteCategory(category.id)
      await load()
    } catch (err) {
      setCatError(err.message)
    }
  }

  return (
    <div className="stack">
      {error && <div className="form-error" role="alert">{error}</div>}

      <div className="panel">
        <div className="panel-head">
          <h2>Dishes <span className="muted small">({products.length})</span></h2>
          <button className="btn small" type="button" onClick={openNew}>+ Add dish</button>
        </div>

        <div className="toolbar">
          <input
            className="input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search dishes…"
            aria-label="Search dishes"
          />
          <select className="input" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category">
            <option value="all">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Dish</th>
                <th>Category</th>
                <th>Price</th>
                <th>Type</th>
                <th>Available</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="dish-cell">
                      <img src={product.image || '/images/hero.jpg'} alt="" />
                      <div>
                        <strong>{product.name}</strong>
                        <span className="muted small">{product.description}</span>
                      </div>
                    </div>
                  </td>
                  <td className="muted">{categoryName(product.categoryId)}</td>
                  <td>{money(product.price)}</td>
                  <td><span className={`tag ${product.veg ? 'veg' : 'nonveg'}`}>{product.veg ? 'Veg' : 'Non-veg'}</span></td>
                  <td>
                    <button
                      type="button"
                      className={product.available ? 'switch on' : 'switch'}
                      onClick={() => toggleAvailable(product)}
                      disabled={busyId === product.id}
                      aria-pressed={product.available}
                      aria-label={`Toggle availability for ${product.name}`}
                    >
                      <span />
                    </button>
                  </td>
                  <td className="row-actions">
                    <button className="link-button" type="button" onClick={() => openEdit(product)}>Edit</button>
                    <button className="link-button danger" type="button" onClick={() => removeDish(product)} disabled={busyId === product.id}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visible.length === 0 && <p className="muted">No dishes match that search.</p>}
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Categories</h2>
        </div>
        <div className="category-list">
          {categories.map((category) => (
            <div className="category-row" key={category.id}>
              <img src={category.image || '/images/hero.jpg'} alt="" />
              <div>
                <strong>{category.name}</strong>
                <span className="muted small">{category.tagline || '—'}</span>
              </div>
              <span className="muted small">{products.filter((p) => p.categoryId === category.id).length} dishes</span>
              <button className="link-button danger" type="button" onClick={() => removeCategory(category)}>Delete</button>
            </div>
          ))}
        </div>

        <form className="inline-form" onSubmit={addCategory}>
          <input
            className="input"
            value={catForm.name}
            onChange={(event) => setCatForm({ ...catForm, name: event.target.value })}
            placeholder="New category name"
            required
          />
          <input
            className="input"
            value={catForm.tagline}
            onChange={(event) => setCatForm({ ...catForm, tagline: event.target.value })}
            placeholder="Short tagline"
          />
          <button className="btn small" type="submit">Add category</button>
        </form>
        {catError && <div className="form-error">{catError}</div>}
      </div>

      {editing && (
        <div className="modal-layer" role="dialog" aria-modal="true" aria-label={editing === 'new' ? 'Add dish' : 'Edit dish'}>
          <form className="modal" onSubmit={saveDish}>
            <div className="panel-head">
              <h2>{editing === 'new' ? 'Add a dish' : 'Edit dish'}</h2>
              <button className="icon-button" type="button" onClick={() => setEditing(null)} aria-label="Close">×</button>
            </div>

            <div className="form-grid">
              <label className="field span-2">
                <span>Name</span>
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              </label>
              <label className="field">
                <span>Category</span>
                <select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} required>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Price (₹)</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.price}
                  onChange={(event) => setForm({ ...form, price: event.target.value })}
                  required
                />
              </label>
              <label className="field">
                <span>Discount (%)</span>
                <input
                  type="number"
                  min="0"
                  max="80"
                  step="5"
                  value={form.discount}
                  onChange={(event) => setForm({ ...form, discount: event.target.value })}
                />
              </label>
              <label className="field">
                <span>Badge</span>
                <select
                  value={form.tags?.[0] || ''}
                  onChange={(event) => setForm({ ...form, tags: event.target.value ? [event.target.value] : [] })}
                >
                  <option value="">None</option>
                  <option value="bestseller">Bestseller</option>
                  <option value="recommended">Recommended</option>
                  <option value="new">New arrival</option>
                  <option value="special">Special dish</option>
                </select>
              </label>
              <label className="field span-2">
                <span>Description</span>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                />
              </label>
              <label className="field span-2">
                <span>Image</span>
                <div className="image-picker">
                  {IMAGE_CHOICES.map((choice) => (
                    <button
                      key={choice.src}
                      type="button"
                      className={form.image === choice.src ? 'image-choice active' : 'image-choice'}
                      onClick={() => setForm({ ...form, image: choice.src })}
                      title={choice.label}
                    >
                      <img src={choice.src} alt={choice.label} />
                    </button>
                  ))}
                </div>
                <input
                  className="input"
                  value={form.image}
                  onChange={(event) => setForm({ ...form, image: event.target.value })}
                  placeholder="/images/gravy.jpg or https://…"
                />
              </label>
              <label className="check">
                <input type="checkbox" checked={form.veg} onChange={(event) => setForm({ ...form, veg: event.target.checked })} />
                Vegetarian
              </label>
              <label className="check">
                <input type="checkbox" checked={form.available} onChange={(event) => setForm({ ...form, available: event.target.checked })} />
                Available to order
              </label>
            </div>

            {formError && <div className="form-error">{formError}</div>}

            <div className="modal-actions">
              <button className="btn small" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save dish'}</button>
              <button className="link-button" type="button" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
