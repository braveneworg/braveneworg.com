import type { Pricing } from '@/payload-types';

// The add-ons sentence in the business plan's "Services and pricing" section.
export const pricingSeed: Omit<Pricing, 'id'> = {
  addOns: [
    { name: 'Online booking', price: '$750' },
    { name: 'Stripe payments or deposits', price: '$1,200' },
    { name: 'Light e-commerce under 50 products', price: '$2,500' },
    { name: 'Professional copywriting and photography through partners', price: 'pass-through plus 15%' },
    { name: 'Additional service-area pages', price: '$300 each' },
  ],
};
