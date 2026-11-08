import type { ProcessStepsBlock } from '@/payload-types';

// Shared by the styleguide and the spec: the sales conversation of the business plan.
export const processStepsExample: ProcessStepsBlock = {
  blockType: 'processSteps',
  heading: 'How it works',
  steps: [
    {
      title: 'Audit',
      description: 'A recorded video of your site on a phone, within 2 business days of payment.',
      icon: 'video',
    },
    { title: '20-minute call', description: 'About your business, not the site.', icon: 'message-circle' },
    { title: 'One-page proposal', description: 'A single recommended package.', icon: 'file-text' },
    { title: 'Deposit', description: '50% deposit to schedule, 50% at launch.', icon: 'wallet' },
  ],
};
