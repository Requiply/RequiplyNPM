import { RequiplyBundle, RequiplyDatePicker, RequiplyProduct, RequiplyProductCard, useRequiplyCart } from '@requiply/react'
import { useEffect, useState } from 'react'

const CARDS = ['lyzhi-atomic-redster-x5', 'lyzhni-cherevyky-salomon-s-pro', 'sholom-giro']

/** The kits the shop offers, read from its public booking page API (id and name). */
function useKits(): Array<{ id: string, name: string }> {
  const [kits, setKits] = useState<Array<{ id: string, name: string }>>([])
  useEffect(() => {
    const env = import.meta.env
    const api = env.VITE_REQUIPLY_API_URL || 'https://api.requiply.com'
    fetch(`${api}/api/portal/v1/orgs/${env.VITE_REQUIPLY_ORG}/bundles`)
      .then(response => response.json())
      .then((body: { bundles?: Array<{ id: string, name: string }> }) => setKits(body.bundles ?? []))
      .catch(() => setKits([]))
  }, [])
  return kits
}

/** A ski rental site: kit cards, widget cards with variants, and a custom tile that picks the variant itself. */
export function SkiApp() {
  const { ready, count, openCart } = useRequiplyCart()
  const [size, setSize] = useState<string | null>(null)
  const kits = useKits()
  const kitsOnly = new URLSearchParams(window.location.search).has('kits')

  return (
    <div className="page ski">
      <header className="header">
        <strong>Прокат «Карпати Ski»</strong>
        <button type="button" className="badge" disabled={!ready} onClick={openCart}>
          Кошик <span data-testid="cart-count">{count}</span>
        </button>
      </header>

      <section>
        <h1>Лижі та черевики на ваші дати</h1>
        <div className="dates"><RequiplyDatePicker /></div>
      </section>

      {kits.length > 0 && (
        <section>
          <h2>Комплекти</h2>
          <div className="grid" data-testid="ski-kits">
            {kits.map(kit => <RequiplyBundle key={kit.id} bundle={kit.id} />)}
          </div>
        </section>
      )}

      {!kitsOnly && <section>
        <h2>Картки віджета</h2>
        <div className="grid" data-testid="ski-cards">
          {CARDS.map(slug => <RequiplyProductCard key={slug} item={slug} />)}
        </div>
      </section>}

      {!kitsOnly && <section>
        <h2>Своя верстка: варіант обирає сайт</h2>
        <RequiplyProduct item="lyzhni-cherevyky-salomon-s-pro">
          {({ product, ready: live, hasDates, inCart, add }) => product && (
            <article className="tile ski-tile" data-testid="ski-tile">
              <div className="tile__img">{product.imageUrl && <img src={product.imageUrl} alt={product.name} />}</div>
              <h3 className="tile__name">{product.name}</h3>
              <div className="ski-sizes" role="radiogroup" aria-label={product.variantField?.name}>
                {product.variantField?.options.map((option) => {
                  const free = hasDates ? option.available ?? 0 : option.units
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={size === option.value}
                      className={size === option.value ? 'on' : ''}
                      disabled={free <= 0}
                      data-size={option.value}
                      onClick={() => setSize(option.value)}
                    >
                      {option.value}
                    </button>
                  )
                })}
              </div>
              <div className="tile__foot">
                <p className="tile__status">{inCart ? `У бронюванні: ${inCart}` : ' '}</p>
                <button type="button" className="tile__action tile__add" disabled={!live || !size} onClick={() => add(1, size)}>
                  {size ? `Орендувати: ${size}` : `Оберіть: ${product.variantField?.name ?? 'варіант'}`}
                </button>
              </div>
            </article>
          )}
        </RequiplyProduct>
      </section>}
    </div>
  )
}
