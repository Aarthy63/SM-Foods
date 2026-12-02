const PAGES = {
  privacy: {
    title: 'Privacy policy',
    intro: 'What we collect when you order, and what we never do with it.',
    sections: [
      ['What we collect', 'Your name, phone number, email, delivery address and order history. Passwords are stored only as salted hashes.'],
      ['How we use it', 'To cook and deliver your order, contact you about it, and improve the menu. We do not sell your data.'],
      ['Payments', 'Card and UPI details are handled by Razorpay. SM Foods never sees or stores your full card number.'],
      ['Retention', 'Order records are kept for accounting and support. You can ask us to delete your account and personal data at any time.'],
    ],
  },
  terms: {
    title: 'Terms & conditions',
    intro: 'The short version of the agreement between you and SM Foods.',
    sections: [
      ['Orders', 'Prices, availability and delivery times are shown before you pay. We may cancel an order if an item sells out, and you will be refunded in full.'],
      ['Delivery', 'We deliver within the stated radius of each kitchen. Delays caused by weather or traffic are possible; call us if an order is late.'],
      ['Coupons', 'One coupon per order. Coupons cannot be exchanged for cash and may be withdrawn at any time.'],
      ['Alcohol & restrictions', 'Only food and non-alcoholic beverages are sold. You must be able to receive the order at the address provided.'],
    ],
  },
  refund: {
    title: 'Refund policy',
    intro: 'If something is wrong with your food, we make it right.',
    sections: [
      ['Wrong or missing items', 'Report within 2 hours of delivery with your order number. We will refund the item or send a replacement.'],
      ['Quality issues', 'Share a photo of the dish and we will investigate with the kitchen. Approved complaints are refunded in full for that dish.'],
      ['Cancellations', 'You can cancel free of charge before the kitchen starts cooking. Once preparation begins, cancellation is at our discretion.'],
      ['Timeline', 'Online refunds reach the original payment method in 5–7 working days. Cash-on-delivery orders are refunded by UPI or cash.'],
    ],
  },
}

export default function Legal({ page = 'privacy', settings, navigate }) {
  const content = PAGES[page] || PAGES.privacy

  return (
    <div className="legal-page">
      <div className="container narrow">
        <button className="text-button" type="button" onClick={() => navigate('/')}>← Back home</button>
        <h1 className="serif">{content.title}</h1>
        <p className="muted">{content.intro}</p>
        <div className="legal-sections">
          {content.sections.map(([title, text]) => (
            <section key={title}>
              <h3 className="serif">{title}</h3>
              <p>{text}</p>
            </section>
          ))}
        </div>
        <p className="field-note">
          Questions? Email {settings.email} or call {settings.phone}.
        </p>
      </div>
    </div>
  )
}
