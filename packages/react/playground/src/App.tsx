import { RequiplyBookButton, RequiplyDatePicker, RequiplyProduct, RequiplyProductCard, useRequiplyCart } from '@requiply/react'
import { useState } from 'react'

const SLUGS = ['blackmagic-studio-camera-4k-plus', 'atem-mini-pro', 'rode-nt1-a', 'epson-eb-fh06-6']

export function App() {
  const { ready, count, openCart } = useRequiplyCart()
  const [featured, setFeatured] = useState(SLUGS[0]!)

  return (
    <div className="page">
      <header className="header">
        <strong>Rental demo (React)</strong>
        <button type="button" className="badge" disabled={!ready} onClick={openCart}>
          Cart <span data-testid="cart-count">{count}</span>
        </button>
      </header>

      <section>
        <h1>Rent equipment for your event</h1>
        <div className="dates"><RequiplyDatePicker /></div>
      </section>

      <section>
        <h2>Widget cards</h2>
        <div className="grid">
          {SLUGS.map(slug => <RequiplyProductCard key={slug} item={slug} />)}
        </div>
      </section>

      <section>
        <h2>Your own markup</h2>
        <div className="grid">
          {SLUGS.map(slug => (
            <RequiplyProduct key={slug} item={slug}>
              {({ product, ready: live, price, hasDates, available, soldOut, inCart, add, setQuantity }) => product && (
                <article className="tile" data-testid={`tile-${slug}`}>
                  <div className="tile__img">{product.imageUrl && <img src={product.imageUrl} alt={product.name} />}</div>
                  <h3 className="tile__name" title={product.name}>{product.name}</h3>
                  <div className="tile__foot">
                    <p className="tile__price">{price ?? product.price} <small>/ {product.priceType}</small></p>
                    <p className="tile__status">{live && hasDates && available !== null ? `${available} free on your dates` : ' '}</p>
                    {inCart
                      ? (
                          <div className="tile__action tile__qty">
                            <button type="button" onClick={() => setQuantity(inCart - 1)}>−</button>
                            <span>{inCart} in booking</span>
                            <button type="button" disabled={available !== null && inCart >= available} onClick={() => setQuantity(inCart + 1)}>+</button>
                          </div>
                        )
                      : <button type="button" className="tile__action tile__add" disabled={!live || soldOut} onClick={() => add()}>Rent</button>}
                  </div>
                </article>
              )}
            </RequiplyProduct>
          ))}
        </div>
      </section>

      <section>
        <h2>Book button (changes with the select)</h2>
        <select value={featured} onChange={event => setFeatured(event.target.value)} data-testid="featured">
          {SLUGS.map(slug => <option key={slug} value={slug}>{slug}</option>)}
        </select>
        <div className="featured"><RequiplyBookButton item={featured} /></div>
      </section>
    </div>
  )
}
