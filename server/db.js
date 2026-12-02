import mongoose from 'mongoose'
import { seedData } from './seed.js'
import { Category, Product } from './models.js'

let ready = false
let attempt = null

export function mongoReady() {
  return ready
}

/**
 * Mongo is used when MONGODB_URI is set and reachable. Otherwise the store
 * falls back to server/data/store.json so the app runs with no setup.
 */
export async function initDb() {
  if (attempt) return attempt
  const uri = process.env.MONGODB_URI

  if (!uri || /^\[TEMPLATE\]/m.test(uri)) {
    console.log('[db] MONGODB_URI not set — using local JSON store (server/data/store.json)')
    attempt = Promise.resolve(false)
    return attempt
  }

  attempt = mongoose
    .connect(uri, { serverSelectionTimeoutMS: 6000 })
    .then(async () => {
      ready = true
      const count = await Product.estimatedDocumentCount()
      await Category.init()
      await Product.init()
      if (count === 0) {
        await Category.insertMany(seedData.categories)
        await Product.insertMany(seedData.products)
        console.log(`[db] seeded ${seedData.products.length} dishes`)
      }
      console.log('[db] connected to MongoDB')
      return true
    })
    .catch((error) => {
      console.warn(`[db] MongoDB unavailable (${error.message}) — using local JSON store`)
      return false
    })

  return attempt
}
