import { indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, indentUnit, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { perl } from '@codemirror/legacy-modes/mode/perl';
import { EditorState, Prec } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { minimalSetup } from 'codemirror';

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.standard(tags.name), tags.bool, tags.null], color: 'var(--code-keyword)' },
  { tag: [tags.string, tags.special(tags.string), tags.regexp], color: 'var(--code-string)' },
  { tag: tags.comment, color: 'var(--code-comment)' },
  { tag: [tags.variableName, tags.definition(tags.variableName), tags.attributeName], color: 'var(--code-variable)' },
  { tag: tags.number, color: 'var(--code-number)' },
]);
const languages = {
  perl: { support: StreamLanguage.define(perl), indent: '    ' },
  javascript: { support: javascript(), indent: '  ' },
};

export function createEditor({ parent, doc, language, label, onChange, onRun }) {
  const { support, indent } = languages[language];
  const run = () => { onRun(); return true; };
  return new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run }])),
        minimalSetup,
        keymap.of([indentWithTab]), // Escape then Tab leaves the editor
        support,
        indentUnit.of(indent),
        syntaxHighlighting(highlight),
        EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', autocapitalize: 'off' }),
        EditorView.updateListener.of((update) => { if (update.docChanged) onChange(update.state.doc.toString()); }),
      ],
    }),
  });
}
