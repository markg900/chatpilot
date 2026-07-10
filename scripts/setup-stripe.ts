// Run with: bun run scripts/setup-stripe.ts
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' });

const plans = [
  { name: 'Starter', price: 2900, description: 'Perfect for small local businesses. Up to 500 conversations/mo, AI Chat Widget, Lead Capture.' },
  { name: 'Pro', price: 7900, description: 'For growing service businesses. Up to 2,000 conversations/mo, Appointment Booking, Calendar Integration, Custom Branding.' },
  { name: 'Business', price: 14900, description: 'Advanced features for power users. Unlimited conversations, Priority AI Support, Team Collaboration, API Access.' },
];

async function setup() {
  for (const plan of plans) {
    // Create or find product
    const products = await stripe.products.list({ active: true });
    let product = products.data.find(p => p.name === plan.name);
    
    if (!product) {
      product = await stripe.products.create({
        name: plan.name,
        description: plan.description,
        metadata: { plan: plan.name.toLowerCase() },
      });
      console.log(`Created product: ${plan.name}`);
    } else {
      console.log(`Found existing product: ${plan.name} (${product.id})`);
    }

    // Create monthly price
    const prices = await stripe.prices.list({ product: product.id, active: true, type: 'recurring' });
    if (prices.data.length === 0) {
      const price = await stripe.prices.create({
        product: product.id,
        unit_amount: plan.price,
        currency: 'usd',
        recurring: { interval: 'month' },
        metadata: { plan: plan.name.toLowerCase() },
      });
      console.log(`  Created price: $${plan.price / 100}/mo (${price.id})`);
    } else {
      console.log(`  Existing price: $${prices.data[0].unit_amount! / 100}/mo (${prices.data[0].id})`);
    }
  }

  // Print all prices for use in the app
  console.log('\n--- Price IDs for app config ---');
  const allPrices = await stripe.prices.list({ active: true, type: 'recurring', limit: 10 });
  for (const price of allPrices.data) {
    const prod = await stripe.products.retrieve(price.product as string);
    console.log(`${prod.name}: ${price.id}`);
  }
}

setup().catch(console.error);