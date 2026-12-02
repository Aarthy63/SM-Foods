import { money } from '../api.js'

export default function CartDrawer({ open, lines, onClose, onChangeQty, onCheckout, navigate }) {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.qty, 0)
  const count = lines.reduce((sum, line) => sum + line.qty, 0)

  return (
    <div className={open ? 'drawer-layer open' : 'drawer-layer'} aria-hidden={!open}>
      <button className="drawer-scrim" type="button" onClick={onClose} aria-label="Close cart" tabIndex={open ? 0 : -1} />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Cart">
        <header className="drawer-head">
          <h2 className="serif">Your cart {count > 0 && <span className="muted small">({count})</span>}</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close cart">×</button>
        </header>

        {lines.length === 0 ? (
          <div className="drawer-empty">
            <p className="muted">Nothing here yet. The tandoor is hot though.</p>
            <button className="btn small" type="button" onClick={() => { onClose(); navigate('/menu') }}>Browse the menu</button>
          </div>
        ) : (
          <>
            <div className="drawer-lines">
              {lines.map((line) => (
                <div className="drawer-line" key={line.key}>
                  <img src={line.image} alt="" />
                  <div className="drawer-line-body">
                    <strong>{line.name}</strong>
                    <span className="muted small">
                      {[line.sizeLabel, ...(line.addons || []).map((addon) => addon.label)].filter(Boolean).join(' · ') || 'Standard'}
                    </span>
                    <div className="drawer-line-foot">
                      <div className="qty-stepper small">
                        <button type="button" onClick={() => onChangeQty(line.key, line.qty - 1)} aria-label="Decrease">−</button>
                        <span>{line.qty}</span>
                        <button type="button" onClick={() => onChangeQty(line.key, line.qty + 1)} aria-label="Increase">+</button>
                      </div>
                      <strong>{money(line.unitPrice * line.qty)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <footer className="drawer-foot">
              <div className="summary-row"><span>Subtotal</span><span>{money(subtotal)}</span></div>
              <p className="field-note">Delivery, taxes and coupons are shown at checkout.</p>
              <button className="btn block" type="button" onClick={onCheckout}>Checkout · {money(subtotal)}</button>
              <button className="text-button center" type="button" onClick={() => { onClose(); navigate('/cart') }}>View full cart</button>
            </footer>
          </>
        )}
      </aside>
    </div>
  )
}
