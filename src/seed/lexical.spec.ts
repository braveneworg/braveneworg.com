import { paragraphs } from './lexical';

describe('paragraphs', () => {
  it('builds one Lexical paragraph per string, under a root node', () => {
    const state = paragraphs('First.', 'Second.');

    expect(state.root.children.map((paragraph) => paragraph.children)).toEqual([
      [{ type: 'text', text: 'First.', detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
      [{ type: 'text', text: 'Second.', detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
    ]);
  });

  it('marks the root as a root node', () => {
    expect(paragraphs('Only.').root).toMatchObject({ type: 'root', version: 1 });
  });
});
