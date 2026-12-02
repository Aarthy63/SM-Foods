import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, money } from '../api.js'

export default function Customers() {
  const [customers, setCustomers] = useState([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    try {
      const { customers: list } = await api.customers()
      setCustomers(list)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return customers
    return customers.filter(
      (customer) =>
        customer.name?.toLowerCase().includes(needle) ||
        customer.email?.toLowerCase().includes(needle) ||
        customer.phone?.includes(needle)
    )
  }, [customers, query])

  async function toggleBlock(customer) {
    setBusyId(customer.id)
    try {
      await api.updateCustomer(customer.id, { blocked: !customer.blocked })
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="stack">
      {error && <div className="form-error">{error}</div>}

      <div className="panel">
        <div className="panel-head">
          <h2>Customers <span className="muted small">({customers.length})</span></h2>
          <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email or phone" aria-label="Search customers" />
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Contact</th>
                <th>Orders</th>
                <th>Spend</th>
                <th>Last order</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((customer) => (
                <tr key={customer.id}>
                  <td><strong>{customer.name}</strong><br /><span className="muted small">{customer.addresses?.length || 0} saved addresses</span></td>
                  <td>{customer.email}<br /><span className="muted small">{customer.phone}</span></td>
                  <td>{customer.orderCount}</td>
                  <td>{money(customer.spend)}</td>
                  <td className="muted small">
                    {customer.lastOrder ? new Date(customer.lastOrder).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—'}
                  </td>
                  <td><span className={`tag ${customer.blocked ? 'cancelled' : 'paid'}`}>{customer.blocked ? 'Blocked' : 'Active'}</span></td>
                  <td>
                    <button className="link-button" type="button" onClick={() => toggleBlock(customer)} disabled={busyId === customer.id}>
                      {customer.blocked ? 'Unblock' : 'Block'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!visible.length && <p className="muted">No customers yet. Accounts created on the storefront appear here.</p>}
      </div>
    </div>
  )
}
