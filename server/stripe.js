const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Service prices in cents
const SERVICE_PRICES = {
  private_car_pickup: 500, // $5.00
  escort_service: 300 // $3.00
};

const SERVICE_NAMES = {
  private_car_pickup: 'Private Car Pickup',
  escort_service: 'Escort Service'
};

// Create payment intent
async function createPaymentIntent(services, bookingId) {
  // Calculate total amount
  let totalAmount = 0;
  const lineItems = [];

  for (const service of services) {
    if (SERVICE_PRICES[service]) {
      totalAmount += SERVICE_PRICES[service];
      lineItems.push({
        name: SERVICE_NAMES[service],
        amount: SERVICE_PRICES[service],
        serviceType: service
      });
    }
  }

  if (totalAmount === 0) {
    throw new Error('No valid services selected');
  }

  // Create payment intent
  const paymentIntent = await stripe.paymentIntents.create({
    amount: totalAmount,
    currency: 'usd',
    automatic_payment_methods: { enabled: true },
    metadata: {
      booking_id: bookingId,
      services: JSON.stringify(lineItems.map(item => item.serviceType))
    }
  });

  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
    amount: totalAmount,
    lineItems
  };
}

// Confirm payment and update database
async function confirmPayment(paymentIntentId) {
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  
  return {
    status: paymentIntent.status,
    amount: paymentIntent.amount,
    metadata: paymentIntent.metadata
  };
}

// Create checkout session (alternative approach)
async function createCheckoutSession(services, bookingId, successUrl, cancelUrl) {
  const lineItems = [];

  for (const service of services) {
    if (SERVICE_PRICES[service]) {
      lineItems.push({
        price_data: {
          currency: 'usd',
          product_data: {
            name: SERVICE_NAMES[service],
          },
          unit_amount: SERVICE_PRICES[service],
        },
        quantity: 1,
      });
    }
  }

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: lineItems,
    mode: 'payment',
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      booking_id: bookingId,
      services: JSON.stringify(services)
    }
  });

  return {
    sessionId: session.id,
    url: session.url
  };
}

// Webhook handler
async function handleWebhookEvent(event) {
  switch (event.type) {
    case 'payment_intent.succeeded':
      return {
        type: 'payment_success',
        paymentIntentId: event.data.object.id,
        bookingId: event.data.object.metadata.booking_id
      };
    
    case 'payment_intent.payment_failed':
      return {
        type: 'payment_failed',
        paymentIntentId: event.data.object.id,
        bookingId: event.data.object.metadata.booking_id
      };
    
    case 'checkout.session.completed':
      return {
        type: 'checkout_completed',
        sessionId: event.data.object.id,
        bookingId: event.data.object.metadata.booking_id
      };
    
    default:
      return null;
  }
}

module.exports = {
  stripe,
  SERVICE_PRICES,
  SERVICE_NAMES,
  createPaymentIntent,
  confirmPayment,
  createCheckoutSession,
  handleWebhookEvent
};
