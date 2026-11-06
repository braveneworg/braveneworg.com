import type { ProcessStepsBlock } from '@/payload-types';

// Shared by the styleguide and the spec.
export const processStepsExample: ProcessStepsBlock = {
  blockType: 'processSteps',
  heading: 'How it works',
  steps: [
    { title: 'Audit', description: 'A recorded video of your site on a phone, within 2 business days.' },
    { title: '20-minute call', description: 'About your business, not the site.' },
    { title: 'One-page proposal', description: 'A single recommended package.' },
    { title: 'Deposit', description: '50% deposit to schedule, 50% at launch.' },
  ],
};
