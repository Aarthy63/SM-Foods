import { useState } from 'react'

export function About({ settings, navigate }) {
  return (
    <div className="about-page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Our story</span>
            <h1 className="serif">About SM Foods</h1>
          </div>
        </div>

        <div className="about-grid">
          <div className="about-copy">
            <p className="lede">{settings.about}</p>
            <p>
              Every gravy is built from scratch each morning: tomatoes reduced for hours, cashews soaked
              overnight, whole spices toasted in small batches. Breads are slapped onto the clay tandoor
              only when your order lands, and the grill is fired with charcoal — never a gas flame.
            </p>
            <p>
              We deliver within an 8 km radius of each kitchen so food reaches you within 30 minutes. If it
              does not, call us and we will make it right.
            </p>
            <div className="stat-row">
              <div><strong>3</strong><span>kitchens in Hyderabad</span></div>
              <div><strong>38</strong><span>dishes, cooked to order</span></div>
              <div><strong>2,700+</strong><span>customer ratings</span></div>
              <div><strong>4.7★</strong><span>average rating</span></div>
            </div>
            <button className="btn" type="button" onClick={() => navigate('/menu')}>Explore the menu</button>
          </div>
          <div className="about-visual">
            <img src="/images/hero.jpg" alt="The SM Foods kitchen spread" />
            <img src="/images/tandoori.jpg" alt="Tandoori chicken on the grill" className="secondary" />
          </div>
        </div>

        <section className="values-grid">
          {[
            { title: 'Cooked to order', text: 'Nothing sits under a heat lamp. Your dish starts when your order is confirmed.' },
            { title: 'Honest pricing', text: 'Menu prices include the food. Taxes and delivery are shown before you pay.' },
            { title: 'Safe packaging', text: 'Leak-proof containers, sealed bags and contactless handover on request.' },
          ].map((value) => (
            <article key={value.title} className="value-card">
              <h3 className="serif">{value.title}</h3>
              <p className="muted">{value.text}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  )
}

export function Contact({ settings, outlets }) {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [sent, setSent] = useState(false)

  return (
    <div className="contact-page">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">We are listening</span>
            <h1 className="serif">Contact us</h1>
            <p className="muted">Order issues, bulk catering or feedback — the kitchen answers within a few hours.</p>
          </div>
        </div>

        <div className="contact-grid">
          <form
            className="panel contact-form"
            onSubmit={(event) => {
              event.preventDefault()
              setSent(true)
              setForm({ name: '', email: '', message: '' })
            }}
          >
            <h2 className="serif">Send a message</h2>
            <label className="field">
              <span>Your name</span>
              <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
            <label className="field">
              <span>Email or phone</span>
              <input required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </label>
            <label className="field">
              <span>Message</span>
              <textarea required rows={4} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} />
            </label>
            {sent && <p className="form-note">Thanks — your message is noted. This demo does not send email.</p>}
            <button className="btn" type="submit">Send message</button>
          </form>

          <div className="contact-side">
            <div className="panel">
              <h3 className="serif">Head office</h3>
              <p>{settings.address}</p>
              <p><a href={`tel:${settings.phone.replace(/\s/g, '')}`}>{settings.phone}</a></p>
              <p className="muted small">{settings.email} · {settings.hours}</p>
            </div>
            <div className="panel">
              <h3 className="serif">Our kitchens</h3>
              {outlets.map((outlet) => (
                <div key={outlet.id} className="contact-outlet">
                  <strong>{outlet.name}</strong>
                  <span className="muted small">{outlet.address}</span>
                  <span className="muted small">{outlet.phone} · {outlet.hours}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
