/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { bold, bulletList, code, heading, italic, link, paragraph, paragraphs, richText, text } from './lexical';

describe('paragraphs', () => {
  it('builds one Lexical paragraph per string, under a root node', () => {
    const state = paragraphs('First.', 'Second.');

    expect(state.root.children.map((node) => node.children)).toEqual([
      [{ type: 'text', text: 'First.', detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
      [{ type: 'text', text: 'Second.', detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
    ]);
  });

  it('marks the root as a root node', () => {
    expect(paragraphs('Only.').root).toMatchObject({ type: 'root', version: 1 });
  });
});

describe('richText', () => {
  it('puts the given block nodes under a root node, in order', () => {
    const state = richText(heading('h2', 'Title'), paragraph('Body.'));

    expect({
      root: { type: state.root.type, version: state.root.version },
      blocks: state.root.children.map(({ type }) => type),
    }).toEqual({ root: { type: 'root', version: 1 }, blocks: ['heading', 'paragraph'] });
  });
});

describe('heading', () => {
  it('is a heading node with the given tag and one plain text child', () => {
    expect(heading('h2', '1. It takes too long')).toMatchObject({
      type: 'heading',
      tag: 'h2',
      children: [{ type: 'text', text: '1. It takes too long', format: 0 }],
    });
  });
});

describe('paragraph', () => {
  it('turns a bare string into a plain text node', () => {
    expect(paragraph('Plain.')).toMatchObject({
      type: 'paragraph',
      children: [{ type: 'text', text: 'Plain.', format: 0 }],
    });
  });

  it('keeps inline nodes in order between strings', () => {
    const node = paragraph(bold('Check:'), ' tap the number. ', link('Request a website audit', '/audit'));

    expect(node.children.map(({ type }) => type)).toEqual(['text', 'text', 'link']);
  });
});

describe('text and bold', () => {
  it('text is a plain text node', () => {
    expect(text('Plain.')).toEqual({
      type: 'text',
      text: 'Plain.',
      detail: 0,
      format: 0,
      mode: 'normal',
      style: '',
      version: 1,
    });
  });

  it('bold sets only the bold bit of the format', () => {
    expect(bold('Check:')).toMatchObject({ type: 'text', text: 'Check:', format: 1 });
  });

  it('italic sets only the italic bit of the format', () => {
    expect(italic('the standard we design toward')).toMatchObject({
      type: 'text',
      text: 'the standard we design toward',
      format: 2,
    });
  });

  it('code sets only the code bit of the format', () => {
    expect(code('<button>')).toMatchObject({ type: 'text', text: '<button>', format: 16 });
  });
});

describe('link', () => {
  it('is a custom link to the URL, around plain text', () => {
    expect(link('Request a website audit', '/audit')).toMatchObject({
      type: 'link',
      fields: { linkType: 'custom', url: '/audit' },
      children: [{ type: 'text', text: 'Request a website audit', format: 0 }],
    });
  });

  // Where a link opens is read from its address when it is drawn (`isOutsideLink`), so the node says nothing of it.
  it('stores an address and nothing about the tab it opens in', () => {
    expect(link('WebAIM Million', 'https://webaim.org/projects/million/').fields).toEqual({
      linkType: 'custom',
      url: 'https://webaim.org/projects/million/',
    });
  });
});

describe('bulletList', () => {
  const list = bulletList(['One.'], [bold('Two.'), ' And more.']);

  it('is an unordered list node', () => {
    expect(list).toMatchObject({ type: 'list', listType: 'bullet', tag: 'ul', start: 1 });
  });

  it('numbers its items from one, as the editor does', () => {
    expect(list.children.map(({ type, value }) => ({ type, value }))).toEqual([
      { type: 'listitem', value: 1 },
      { type: 'listitem', value: 2 },
    ]);
  });

  it('turns a bare string in an item into a plain text node, beside its inline nodes', () => {
    expect(list.children.map(({ children }) => children)).toMatchObject([
      [{ type: 'text', text: 'One.', format: 0 }],
      [
        { type: 'text', text: 'Two.', format: 1 },
        { type: 'text', text: ' And more.', format: 0 },
      ],
    ]);
  });
});
