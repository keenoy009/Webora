import api from './api'

let configPromise = null

/** Billing config (packs, enabled, test mode), fetched once per page load. */
export const getBillingConfig = () => {
  if (!configPromise) {
    configPromise = api.get('/billing/config')
      .then((res) => res.data)
      .catch((err) => {
        configPromise = null
        throw err
      })
  }
  return configPromise
}

/** Sends the user to Stripe Checkout for a credit pack. */
export const startCheckout = async (packId) => {
  const { data } = await api.post('/billing/checkout', { packId })
  window.location.assign(data.url)
}

export const formatMoney = (amount, currency = 'usd') =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: currency.toUpperCase() }).format(amount / 100)

export const perCredit = (pack) =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: pack.currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  }).format(pack.amount / pack.credits / 100)
