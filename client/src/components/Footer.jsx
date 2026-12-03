import ScrollReveal from './ScrollReveal.jsx'

export default function Footer({ settings, payment, navigate }) {
  const go = (to) => (event) => {
    event.preventDefault()
    navigate(to)
  }

  return (
    <footer className="site-footer" id="visit">
      <ScrollReveal as="div" className="container footer-grid" variant="fade-up">
        <div className="footer-brand">
          <img src="/logo.webp" alt="SM Foods" width="74" height="74" />
          <p>
            Tandoor, curry and grill — cooked to order in small batches, packed hot, and sent out
            across Hyderabad.
          </p>
          <div className="footer-social">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">Instagram</a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">Facebook</a>
            <a href="https://wa.me/919000000000" target="_blank" rel="noreferrer" aria-label="WhatsApp">WhatsApp</a>
          </div>
        </div>

        <div className="footer-col">
          <h4>Company</h4>
          <a href="/about" onClick={go('/about')}>About us</a>
          <a href="/contact" onClick={go('/contact')}>Contact us</a>
          <a href="/restaurants" onClick={go('/restaurants')}>Our restaurants</a>
          <a href="/offers" onClick={go('/offers')}>Offers</a>
          <a href="/admin">Admin panel ↗</a>
        </div>

        <div className="footer-col">
          <h4>Quick links</h4>
          <a href="/menu" onClick={go('/menu')}>Food menu</a>
          <a href="/cart" onClick={go('/cart')}>Cart</a>
          <a href="/track" onClick={go('/track')}>Track order</a>
          <a href="/account?tab=orders" onClick={go('/account?tab=orders')}>My orders</a>
          <a href="/account?tab=wishlist" onClick={go('/account?tab=wishlist')}>Wishlist</a>
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a>
          <a href={`mailto:${settings.email}`}>{settings.email}</a>
          <span className="muted small">{settings.address}</span>
          <span className="muted small">{settings.hours}</span>
        </div>

        <div className="footer-col">
          <h4>Payments &amp; policies</h4>
          <div className="pay-badges">
            <span className="pay-badge">{payment.mode === 'razorpay' ? 'Razorpay' : 'Demo gateway'}</span>
            <span className="pay-badge">UPI</span>
            <span className="pay-badge">Cards</span>
            <span className="pay-badge">Net banking</span>
            <span className="pay-badge">COD</span>
          </div>
          <a href="/privacy" onClick={go('/privacy')}>Privacy policy</a>
          <a href="/terms" onClick={go('/terms')}>Terms &amp; conditions</a>
          <a href="/refund" onClick={go('/refund')}>Refund policy</a>
        </div>
      </ScrollReveal>

      <ScrollReveal as="div" className="container footer-bottom" variant="fade-in" delay={120}>
        <span>© {new Date().getFullYear()} SM Foods. All rights reserved.</span>
        <span>{settings.announcement}</span>
      </ScrollReveal>
    </footer>
  )
}