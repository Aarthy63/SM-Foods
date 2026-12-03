import { CouponCard } from './Home.jsx'
import ScrollReveal from './ScrollReveal.jsx'

export default function Offers({ coupons, testimonials, navigate }) {
  return (
    <div className="offers-page">
      <div className="container">
        <ScrollReveal as="div" className="page-head" variant="fade-up" scrub>
          <div>
            <span className="eyebrow">Save more, eat more</span>
            <h1 className="serif">Offers &amp; discounts</h1>
            <p className="muted">Tap a code to copy it, then apply it at checkout. One coupon per order.</p>
          </div>
        </ScrollReveal>

        <ScrollReveal as="div" className="promo-banner" variant="zoom">
          <div>
            <span className="pill">First order</span>
            <h2 className="serif">50% off your first order</h2>
            <p className="muted">Up to ₹150 off on orders above ₹299. Code auto-applies if you have not ordered yet.</p>
          </div>
          <button className="btn" type="button" onClick={() => navigate('/menu')}>Order now</button>
        </ScrollReveal>

        <div className="coupon-grid wide">
          {coupons.map((coupon, index) => (
            <ScrollReveal key={coupon.code} variant="fade-up" delay={(index % 6) * 70}>
              <CouponCard coupon={coupon} />
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal as="section" className="offers-note" variant="fade-up">
          <h3 className="serif">How coupons work</h3>
          <ul>
            <li>Enter the code on the cart or checkout page and press Apply.</li>
            <li>Minimum order values and maximum discounts are shown on each coupon.</li>
            <li>Coupons cannot be combined and are not refundable as cash.</li>
          </ul>
        </ScrollReveal>

        <section className="testimonial-grid small">
          {testimonials.slice(0, 2).map((item, index) => (
            <ScrollReveal key={item.id} as="blockquote" className="testimonial" variant="fade-up" delay={index * 90}>
              <span className="stars" aria-hidden="true">{'★'.repeat(item.rating)}</span>
              <p>“{item.text}”</p>
              <footer><strong>{item.name}</strong><span className="muted small">{item.area}</span></footer>
            </ScrollReveal>
          ))}
        </section>
      </div>
    </div>
  )
}
