import { z } from 'zod';

import { TURNSTILE_TOKEN_FIELD } from '@/lib/turnstile';

import {
  emailField,
  FORM_IDLE,
  HONEYPOT_FIELD,
  honeypotField,
  optionalText,
  requiredText,
  turnstileTokenField,
} from './form-fields';

describe('requiredText', () => {
  const field = requiredText('Enter it.', 5);

  it('trims and keeps a value', () => {
    expect(field.parse('  hi  ')).toBe('hi');
  });

  it('refuses blank with the given message', () => {
    expect(field.safeParse('   ').error?.issues[0]?.message).toBe('Enter it.');
  });

  it('bounds the length', () => {
    expect(field.safeParse('toolong').error?.issues[0]?.message).toBe('Keep this under 5 characters.');
  });
});

describe('optionalText', () => {
  const field = optionalText(5);

  it('turns blank into undefined', () => {
    expect([field.parse(''), field.parse('  '), field.parse(undefined)]).toEqual([undefined, undefined, undefined]);
  });

  it('keeps a trimmed value and bounds the length', () => {
    expect([field.parse(' ok '), field.safeParse('toolong').success]).toEqual(['ok', false]);
  });
});

describe('emailField', () => {
  it('accepts an address and refuses anything else with one message', () => {
    expect([emailField.parse(' pat@example.com '), emailField.safeParse('nope').error?.issues[0]?.message]).toEqual([
      'pat@example.com',
      'Enter an email address, like you@example.com.',
    ]);
  });
});

describe('honeypot', () => {
  // Named so browser autofill leaves it alone; every form uses the same one,
  // so the gate can recognise a filled honeypot without being told its name.
  it('is one field for every form', () => {
    expect(HONEYPOT_FIELD).toBe('fax_number');
  });

  it('is only valid empty or absent', () => {
    const schema = z.object({ [HONEYPOT_FIELD]: honeypotField });

    expect([
      schema.safeParse({}).success,
      schema.safeParse({ [HONEYPOT_FIELD]: '' }).success,
      schema.safeParse({ [HONEYPOT_FIELD]: 'http://spam.example' }).success,
    ]).toEqual([true, true, false]);
  });
});

describe('turnstileTokenField', () => {
  it('is optional, since the widget never runs with JavaScript off', () => {
    const schema = z.object({ [TURNSTILE_TOKEN_FIELD]: turnstileTokenField });

    expect([schema.parse({}), schema.parse({ [TURNSTILE_TOKEN_FIELD]: ' tok ' })]).toEqual([
      {},
      { [TURNSTILE_TOKEN_FIELD]: 'tok' },
    ]);
  });
});

describe('FORM_IDLE', () => {
  // What a form's action state holds before the form is sent: nothing to
  // thank for, nothing to announce. One for every lead form.
  it('is a form that has neither succeeded nor been refused', () => {
    expect(FORM_IDLE).toEqual({ success: false });
  });
});
