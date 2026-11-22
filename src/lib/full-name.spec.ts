import { fullName } from './full-name';

describe('fullName', () => {
  it('is the first name, a space and the last name', () => {
    expect(fullName({ firstName: 'Pat', lastName: 'Owner' })).toBe('Pat Owner');
  });

  it('is whichever name there is when one is missing', () => {
    expect([fullName({ firstName: 'Pat' }), fullName({ lastName: 'Owner' }), fullName({})]).toEqual([
      'Pat',
      'Owner',
      '',
    ]);
  });

  it('reads a name stored as nothing as missing', () => {
    expect(fullName({ firstName: null, lastName: 'Owner' })).toBe('Owner');
  });
});
